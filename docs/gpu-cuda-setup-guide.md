---
title: GPU and CUDA Setup
description: Choose an NVIDIA image, check the driver, and run CUDA workloads in containers on TunaOS.
---

# GPU and CUDA Setup

This guide shows how to set up an NVIDIA GPU on TunaOS. It covers image choice, driver checks, CUDA development, and AI servers in containers.

AMD and Intel GPUs use open-source drivers. This guide does not cover them.

## Choose an image

| Flavor | Use it when |
| --- | --- |
| `-nvidia` | You have a supported NVIDIA GPU and want its driver |
| `-hwe` | Your hardware needs the Hardware Enablement image. It has no NVIDIA driver |

Do not use `-nvidia-hwe`. TunaOS builds `ghcr.io/tuna-os/albacore:gnome-nvidia-hwe` again, as a trial. It is [unproven](./albacore.md#installer-test-status): its Gate boot (the start-up test of the built image) passed in a VM, but no test on NVIDIA hardware and no installer run is on record. TunaOS also builds `ghcr.io/tuna-os/yellowfin:gnome-nvidia-hwe` and `ghcr.io/tuna-os/skipjack:gnome-nvidia-hwe` again. Both are unproven: the Gate boot of [Yellowfin](./yellowfin.md#installer-test-status) and of [Skipjack](./skipjack.md#installer-test-status) is not run.

All `-nvidia` images are for x86_64 (AMD64). There is no ARM64 image with the NVIDIA driver.

| Variant | Driver | CUDA library | NVIDIA Container Toolkit |
| --- | --- | --- | --- |
| Albacore, Yellowfin, Skipjack, Bonito | Open kernel modules | Yes | Yes |
| Marlin | Open kernel modules | Yes | No |
| Flounder | Debian driver | No | No |

For CUDA in containers, use Albacore, Yellowfin, Skipjack or Bonito. The rest of this guide is for those variants. Check the [variant page](/variants) for the desktops that each one has.

### GPU compatibility

The open kernel modules need a Turing GPU or later. See the [NVIDIA list of supported GPUs](https://github.com/NVIDIA/open-gpu-kernel-modules#compatible-gpus).

| GPU | Images with the open kernel modules |
| --- | --- |
| GeForce GTX 16 series, RTX 20 series and later | Supported |
| GeForce GTX 10 series and earlier | Not supported. Use an image without `-nvidia` |

For AI work, use a GPU with 8 GB or more of VRAM.

## Switch to an NVIDIA image

Use `bootc switch`, then reboot:

```bash
sudo bootc switch ghcr.io/tuna-os/albacore:gnome-nvidia
systemctl reboot
```

If the new image causes a problem, run `sudo bootc rollback` and reboot. See [Rollback](./bootc-rollback.md).

The image sets kernel arguments to block `nouveau` and to enable `nvidia-drm.modeset=1`. See [Layers](./layering.md) for how these arguments work.

### Secure Boot

With Secure Boot on, the kernel does not load the driver until you enroll its key. Do this one time for each computer:

```bash
sudo mokutil --import /etc/pki/akmods/certs/akmods-ublue.der
```

Set a password when the command asks for one. Reboot. In the blue screen, select **Enroll MOK**, then **Continue**, and enter the password.

## Check the GPU

Check that the computer sees the GPU and which driver it uses:

```bash
lspci -nnk | grep -A3 -E 'VGA|3D|Display'
```

The correct line is `Kernel driver in use: nvidia`.

Check the driver:

```bash
nvidia-smi
```

The output lists your GPU, the driver version, and the newest CUDA version that the driver supports.

Check for firmware errors. The open kernel modules load the GSP firmware when they start:

```bash
nvidia-smi -q | grep -i 'gsp firmware'
journalctl -b -k | grep -i -E 'nvidia|nvrm'
```

Lines that contain `Xid` are GPU errors. Put them in your report.

Check which GPU draws the desktop. The **About** page of your desktop settings shows it. If your image has `glxinfo`, you can use that:

```bash
glxinfo -B | grep 'OpenGL renderer'
```

### Check performance

Start your workload. In a second terminal, look at the load, power and clock speed:

```bash
nvidia-smi dmon -s pucm
```

A GPU that works hard shows a high `sm` value. A value near 0 means that the workload uses the CPU.

## Set up containers

Keep the CUDA toolkit off the host. Updates replace the host image, and different projects need different CUDA versions.

| Method | Use it for |
| --- | --- |
| Podman container | Builds, training and servers. This guide uses it |
| Toolbox or Distrobox | A shell that you keep, with your home directory in it |
| Flatpak | Graphics applications. It does not give you a CUDA toolkit |

Podman finds the GPU through the Container Device Interface (CDI). List the devices:

```bash
nvidia-ctk cdi list
```

The list must contain `nvidia.com/gpu=all`. If it does not, start the service that writes the CDI file:

```bash
sudo systemctl enable --now nvidia-cdi-refresh.path nvidia-cdi-refresh.service
```

Then test a container:

```bash
podman run --rm --device nvidia.com/gpu=all \
  docker.io/nvidia/cuda:12.4.1-base-ubuntu22.04 nvidia-smi
```

The CUDA version of the container must not be newer than the version that `nvidia-smi` shows on the host.

## Develop with CUDA

### Python and PyTorch

Start a shell in the PyTorch container, with your project in it:

```bash
podman run --rm -it --device nvidia.com/gpu=all \
  -v "$PWD":/work:Z -w /work \
  docker.io/pytorch/pytorch:latest bash
```

In the container, check that PyTorch uses the GPU:

```bash
python3 -c "import torch; print(torch.cuda.is_available(), torch.cuda.get_device_name(0))"
```

Use a fixed image tag, not `latest`, for work that you must repeat.

### Compile CUDA code

The `devel` images contain `nvcc`. Save this file as `hello.cu`:

```cpp
#include <cstdio>

__global__ void hello() { printf("Hello from thread %d\n", threadIdx.x); }

int main() {
  hello<<<1, 4>>>();
  cudaDeviceSynchronize();
}
```

Compile it and run it:

```bash
podman run --rm --device nvidia.com/gpu=all \
  -v "$PWD":/work:Z -w /work \
  docker.io/nvidia/cuda:12.4.1-devel-ubuntu22.04 \
  sh -c 'nvcc hello.cu -o hello && ./hello'
```

The program prints four lines.

## Run AI servers

These commands make each server available only on your computer. Remove `127.0.0.1:` to let other computers connect.

**Ollama** is the easiest way to try a model:

```bash
podman run -d --name ollama --device nvidia.com/gpu=all \
  -v ollama:/root/.ollama -p 127.0.0.1:11434:11434 \
  docker.io/ollama/ollama
podman exec -it ollama ollama run llama3.2
```

**vLLM** serves many requests at the same time:

```bash
podman run -d --name vllm --device nvidia.com/gpu=all \
  --ipc=host -v vllm:/root/.cache/huggingface -p 127.0.0.1:8000:8000 \
  docker.io/vllm/vllm-openai:latest \
  --model Qwen/Qwen2.5-1.5B-Instruct --gpu-memory-utilization 0.8
```

**LocalAI** has an API like the OpenAI API for text, images and sound:

```bash
podman run -d --name localai --device nvidia.com/gpu=all \
  -p 127.0.0.1:8080:8080 \
  docker.io/localai/localai:latest-gpu-nvidia-cuda-12
```

### Memory and resource limits

- **GPU memory:** Podman cannot limit it. Set the limit in the server, such as `--gpu-memory-utilization` in vLLM.
- **System memory and CPU:** add `--memory 16g --cpus 8` to `podman run`.
- **One GPU of many:** use `--device nvidia.com/gpu=0` in place of `all`.
- **See what uses GPU memory:** run `nvidia-smi`. The process list is at the end.

See [AI and ML development](./tunaos/ai-ml-development.md) for more tools.

## Troubleshooting

**`nvidia-smi` says it cannot talk to the driver.** Run `bootc status` and make sure that you booted an `-nvidia` image. If Secure Boot is on, enroll the [key](#secure-boot). If your GPU is a GTX 10 series or earlier, the open kernel modules do not support it.

**The driver stops after an update.** The driver is part of the image, so an update replaces both. Run `sudo bootc rollback` and reboot. If you installed a driver yourself, remove it, because it can conflict with the driver in the image.

**Black screen after the switch.** Select the previous entry in the boot menu. Then run `sudo bootc rollback` to keep it.

**Podman cannot find `nvidia.com/gpu`.** The CDI file is missing. Follow [Set up containers](#set-up-containers).

**Podman finds the GPU, but the container gets "permission denied".** SELinux can block the device. Add `--security-opt=label=disable` to that one container. Do not turn off SELinux for the full system.

**The container says that the CUDA version is too new.** Use a CUDA image tag that is not newer than the version that `nvidia-smi` shows.

**CUDA out of memory.** Run `nvidia-smi` and close other programs that use the GPU. Then use a smaller model, a smaller batch, or a quantized model.

**The GPU is slow.** Run this command during the workload:

```bash
nvidia-smi -q -d PERFORMANCE,TEMPERATURE,POWER
```

The output shows if heat or a power limit slows the clock. On a laptop, connect the power supply.

## Report a problem

Open an issue in the [TunaOS repository](https://github.com/tuna-os/tunaOS/issues). Include the image name, GPU model, and the output of `nvidia-smi` and `bootc status`.
