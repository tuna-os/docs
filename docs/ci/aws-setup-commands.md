---
sidebar_position: 2
title: "AWS setup from the command line"
---

The commands behind [runs-on-aws.md](https://github.com/tuna-os/ci/blob/main/docs/runs-on-aws.md), in order, for a machine
already signed in with `aws`. Status on 2026-12-22: **steps 0 to 5 are done**,
except that the app is still installed on all repositories, and one Kiro seat
was bought instead of two. Each step says what it costs, whether it accepts terms, and how to
undo it.

RunsOn goes in **us-east-2** (Ohio): it ran there before, and the prices and
quotas in the guide are for that region. The Kiro profile can only live in
us-east-1 (N. Virginia) or eu-central-1 (Frankfurt).

| Step | Who | Costs money | Accepts terms |
|---|---|---|---|
| 0. Look | anyone signed in | no | no |
| 1. Alerts | anyone signed in | no | no |
| 2. Quotas | anyone signed in | no, but raises the ceiling | no |
| 3. License key | the account owner | no | no |
| 4. RunsOn stack | anyone signed in, after the owner's yes | **yes**, from the moment it exists | the RunsOn free license's terms |
| 5. GitHub App | an org owner, in the browser | no | yes, GitHub's app permissions |
| 6. Kiro seats | the account owner, in the console | **yes**, $400 a month for two | yes, the purchase |

## Which login

`aws login` works with the account's root user, and so does every step here.
Its credentials are temporary: they renew themselves about every 15 minutes, for
up to 12 hours.

Root cannot be limited, so a mistake with it has no fence. AWS advises
against it for everyday work. What that means per step:

| Step | As root |
|---|---|
| 0. Look | fine |
| 1. Alerts, 2. Quotas | works, low risk: no permissions change and nothing starts |
| 3. License key | works; better as admin |
| 4. RunsOn stack | works, but use an admin login: it runs an outside template that creates IAM roles, so CloudFormation should act as a principal you can log, limit and revoke |
| 6. Kiro seats | use an admin login in the console; a seat goes to an Identity Center user, never to root |

To get an admin login, the owner opens IAM Identity Center, gives their own
user the `AdministratorAccess` permission set on this account, with
multi-factor sign-in, and then runs `aws configure sso --profile tuna-admin`
and `aws sso login --profile tuna-admin`. Run the steps with
`export AWS_PROFILE=tuna-admin`, check `aws sts get-caller-identity`, and end the
root session with `aws logout`. This is the owner's step, because it changes who
can control the account.

On 2026-12-22 the owner chose to run the install as root. The advice above
stands for everyday work afterwards.

## Ceiling

At 128 spot vCPUs, eight 16-vCPU machines can run at once: about $77 a day. A
job that loses its spot machine reruns on on-demand capacity; at 32 on-demand
vCPUs that adds at most two machines, about $50 a day. So the most the quotas
allow is about $127 a day. The budgets in step 1 only send mail; what stops
spending is the [credit stop](#credit-stop) and the spend guard. Quotas that are already higher stay higher: this account had 64
on-demand vCPUs, so its ceiling is about $177 a day.

## 0. Look first (read only)

```sh
export AWS_PAGER="" R=us-east-2
aws sts get-caller-identity
aws cloudformation describe-stacks --region $R \
  --query 'Stacks[].[StackName,StackStatus,CreationTime]' --output table
aws service-quotas get-service-quota --region $R --service-code ec2 --quota-code L-34B43A08 --query Quota.Value   # spot vCPUs
aws service-quotas get-service-quota --region $R --service-code ec2 --quota-code L-1216C47A --query Quota.Value   # on-demand vCPUs
aws service-quotas list-requested-service-quota-change-history --region $R --service-code ec2 \
  --query 'RequestedQuotas[].[QuotaCode,DesiredValue,Status]' --output table
aws ssm describe-parameters --region $R --query 'Parameters[].Name'   # names only, never values
aws ec2 describe-instances --region $R --filters Name=instance-state-name,Values=pending,running,stopped \
  --query 'Reservations[].Instances[].[InstanceId,InstanceType,State.Name]' --output table
aws s3api list-buckets --query "Buckets[?contains(Name, 'runs-on')].Name"
aws freetier get-account-plan-state --region us-east-1
aws budgets describe-budgets --account-id "$(aws sts get-caller-identity --query Account --output text)" \
  --query 'Budgets[].[BudgetName,BudgetLimit.Amount,TimeUnit]' --output table
```

Every command names its region, so the profile's default region does not
matter; look in us-east-2 even if the default is us-east-1. Stop if an old
RunsOn stack is there, and decide about it before step 4. Stop if the account
plan is `FREE`: it refuses the machine sizes the builds need. The credit
balance and the products it covers show in the console, under Billing >
Credits.

## 1. Alerts (free)

```sh
ALERT_EMAIL=   # the owner's address; ask, or reuse the one on an existing budget
curl -fsSLo /tmp/budget-alerts.yaml https://raw.githubusercontent.com/tuna-os/ci/main/aws/budget-alerts.yaml
aws cloudformation deploy --region us-east-1 --stack-name tuna-os-budget-alerts \
  --template-file /tmp/budget-alerts.yaml \
  --parameter-overrides AlertEmail="$ALERT_EMAIL" MonthlyUsageLimit=1300
```

1300 is month one: $900 for builds and $400 for Kiro. Raise it with the same
command as the plan grows.

Undo: `aws cloudformation delete-stack --region us-east-1 --stack-name tuna-os-budget-alerts`

## Credit stop

Two independent stops ([decision 0009](https://github.com/tuna-os/ci/blob/main/docs/decisions/0009-credit-limit.md)).

**Spend guard**, on karnataka, no AWS sign-in needed. The config holds the
size of the credits, so it stays out of this repository.

```sh
install -m 755 scripts/aws-spend-guard.py ~/.local/bin/
install -m 600 aws/spend-guard/config.example.json ~/.config/aws-spend-guard.json   # then edit it
cp aws/spend-guard/aws-spend-guard.{service,timer} ~/.config/systemd/user/
aws-spend-guard.py --init <USD spent so far>
systemctl --user daemon-reload && systemctl --user enable --now aws-spend-guard.timer
```

**AWS credit stop.** Applied 2026-12-22. RunsOn starts machines with one role,
`RunsOnServiceRole`; its full name changes if that stack is made again:

```sh
ROLE=$(aws cloudformation describe-stack-resource --region us-east-2 --stack-name runs-on \
  --logical-resource-id RunsOnServiceRole --query StackResourceDetail.PhysicalResourceId --output text)
aws cloudformation deploy --region us-east-1 --stack-name tuna-os-credit-stop \
  --template-file aws/credit-stop.yaml --capabilities CAPABILITY_IAM \
  --parameter-overrides AlertEmail="$ALERT_EMAIL" CreditTotal=<USD> LaunchRoleNames="$ROLE"
```

To start again after it has stopped: detach the `DenyLaunchPolicy` output from
that role with `aws iam detach-role-policy`.

Undo: `aws cloudformation delete-stack --region us-east-1 --stack-name tuna-os-credit-stop`

## 2. Quotas (free)

Only for a quota that step 0 shows is lower:

```sh
aws service-quotas request-service-quota-increase --region us-east-2 --service-code ec2 --quota-code L-34B43A08 --desired-value 128
aws service-quotas request-service-quota-increase --region us-east-2 --service-code ec2 --quota-code L-1216C47A --desired-value 32
```

AWS may take hours or days to approve. Undo: ask AWS support to lower it.

## 3. License key (the owner, at the keyboard)

The key is in the mail RunsOn sent. Type it at the hidden prompt, in a bash
shell, never in a chat, a file or a command:

```sh
read -rs K && printf %s "$K" | aws ssm put-parameter --region us-east-2 \
  --name /runs-on/license-key --type SecureString --value file:///dev/stdin; unset K
```

Skip this if step 0 listed `/runs-on/license-key` already: it is the same key.

Undo: `aws ssm delete-parameter --region us-east-2 --name /runs-on/license-key`

## 4. RunsOn stack (starts costing)

```sh
aws iam get-role --role-name AWSServiceRoleForECS >/dev/null 2>&1 ||
  aws iam create-service-linked-role --aws-service-name ecs.amazonaws.com

T=https://runs-on.s3.eu-west-1.amazonaws.com/cloudformation/template-v3.8.1.yaml
curl -fsSL "$T" | sha256sum | grep -q '^dfb1e2404dcc06697dedb78a5c1f08f95871141555ef15ec8f6b6f8e5edff56c ' &&
  echo "template unchanged since 2026-12-22" || echo "STOP: the template changed"

A=$(aws sts get-caller-identity --query Account --output text)
aws cloudformation create-stack --region us-east-2 --stack-name runs-on \
  --template-url "$T" --capabilities CAPABILITY_IAM \
  --parameters \
    ParameterKey=GithubOrganization,ParameterValue=tuna-os \
    ParameterKey=LicenseKey,ParameterValue="arn:aws:ssm:us-east-2:$A:parameter/runs-on/license-key" \
    ParameterKey=EmailAddress,ParameterValue="$ALERT_EMAIL" \
    ParameterKey=AppBudgetDailyUsd,ParameterValue=40 \
    ParameterKey=RunnerConfigAutoExtendsFrom,ParameterValue=ci \
    ParameterKey=RepoConfigDefaultBranchOnly,ParameterValue=true
aws cloudformation wait stack-create-complete --region us-east-2 --stack-name runs-on
aws cloudformation describe-stacks --region us-east-2 --stack-name runs-on \
  --query "Stacks[0].Outputs[?OutputKey=='RunsOnEntryPoint'].OutputValue" --output text
```

Stop if the checksum differs: read what changed before going on. The rest of
the parameters stay at their defaults, so there is no NAT gateway and no SSH.
AWS mails a subscription confirmation, which the owner confirms. The stack's
own service runs all the time at a small cost; machines cost only while a job
runs.

Pause: set `MaintenanceMode` to `true` on the stack. Undo: note the bucket
names first with `aws cloudformation list-stack-resources`, then run
`aws cloudformation delete-stack --region us-east-2 --stack-name runs-on`. The
template keeps its two S3 buckets, so delete them afterwards, and the GitHub
App.

## 5. GitHub App (an org owner, in the browser)

Open the entry point that step 4 printed, register the app, and install it on
**selected repositories: `ci` and `tunaos-packages`**. Then refresh the status page
until every check passes. Undo: uninstall and delete the app in the org's
settings.

## 6. Two Kiro Power seats (the owner)

Look first (read only):

```sh
for r in us-east-1 us-east-2; do aws sso-admin list-instances --region $r --query 'Instances[].[InstanceArn,IdentityStoreId]' --output text; done
aws identitystore list-users --region REGION --identity-store-id STORE_ID --query 'Users[].UserName'
```

Each seat needs its own Identity Center user. Kiro's docs describe only the
console for the purchase, so that part has no command here:

1. Open the Kiro console in us-east-1 and look for a **Subscriptions** tab. If
   it is missing, stop: the profile sells only shared seats, and $400 a month
   then buys about 10,000 credits, not 20,000.
2. In Billing > Credits, check that the applicable products include Kiro. If
   they do not, stop: the card would pay.
3. **Users & Groups > Add user > Power**, one user per seat. This is the
   purchase. AWS bills the current month in part, then $200 a seat a month.
4. **Settings > Kiro settings > Enable users to generate API keys**, on.
5. Turn the seats on in hive-lite:
   [kiro-seats.md](https://github.com/tuna-os/hive-lite/blob/main/docs/kiro-seats.md).

Undo: unsubscribe the user in the same list. It takes effect the next month,
and the current month is charged in full.
