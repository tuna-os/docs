---
sidebar_position: 7
title: "AI and ML development"
---

TunaOS `-nvidia` variants ship NVIDIA drivers and CUDA pre-installed, making them ready for GPU-accelerated AI/ML workloads out of the box. This guide covers setting up and running common AI/ML tools.

## Choosing the Right Variant

For AI/ML work, use the `-nvidia` variants:

```bash
# GNOME with NVIDIA + CUDA (stable kernel)
ghcr.io/tuna-os/yellowfin:gnome-nvidia

# KDE Plasma with NVIDIA + CUDA
ghcr.io/tuna-os/albacore:kde-nvidia
```

Do not use `-nvidia-hwe`. TunaOS builds `albacore:gnome-nvidia-hwe` again, as a
trial. It is [unproven](../albacore.md#installer-test-status): its Gate boot
(the start-up test of the built image) passed in a VM, but no test on NVIDIA
hardware and no installer run is on record. TunaOS also builds
`yellowfin:gnome-nvidia-hwe` and `skipjack:gnome-nvidia-hwe` again. Both are
unproven: the Gate boot of [Yellowfin](../yellowfin.md#installer-test-status)
and of [Skipjack](../skipjack.md#installer-test-status) is not run.

Switch to an `-nvidia` variant:

```bash
sudo bootc switch ghcr.io/tuna-os/yellowfin:gnome-nvidia
sudo systemctl reboot
```

## Verify GPU Access

After booting an `-nvidia` variant, verify your GPU is accessible:

```bash
# NVIDIA driver
nvidia-smi

# CUDA toolkit
nvcc --version

# GPU compute capability
nvidia-smi --query-gpu=compute_cap --format=csv
```

Expected output from `nvidia-smi`:

```
+-----------------------------------------------------------------------------+
| NVIDIA-SMI 560.x.xx    Driver Version: 560.x.xx    CUDA Version: 12.8      |
|-------------------------------+----------------------+----------------------+
| GPU  Name        Persistence-M| Bus-Id        Disp.A | Volatile Uncorr. ECC |
|===============================+======================+======================|
|   0  NVIDIA RTX 4090      Off | 00000000:01:00.0  On |                  Off |
+-------------------------------+----------------------+----------------------+
```

## Install AI/ML Tools

### Ollama (Local LLMs)

```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Pull and run a model
ollama pull llama3.2
ollama run llama3.2 "Write a haiku about TunaOS"

# Run with GPU acceleration (automatic on `-nvidia`)
ollama run mistral
```

### PyTorch with CUDA

```bash
# Install PyTorch with CUDA support
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124

# Verify GPU acceleration
python3 -c "import torch; print(f'CUDA available: {torch.cuda.is_available()}'); print(f'Device count: {torch.cuda.device_count()}'); print(f'Device: {torch.cuda.get_device_name(0)}')"
```

### TensorFlow with GPU

```bash
pip install tensorflow[and-cuda]

# Verify GPU
python3 -c "import tensorflow as tf; print(f'GPU: {tf.config.list_physical_devices(\"GPU\")}')"
```

### Containerized Workloads

Run AI/ML containers with GPU passthrough:

```bash
# PyTorch container
podman run --rm --device nvidia.com/gpu=all \
  docker.io/pytorch/pytorch:latest \
  python3 -c "import torch; print(torch.cuda.is_available())"

# Ollama in a container, with its models in a volume
podman run -d --device nvidia.com/gpu=all -v ollama:/root/.ollama \
  -p 11434:11434 --name ollama docker.io/ollama/ollama
```

The `nvidia.com/gpu` device needs the NVIDIA container toolkit and a CDI
specification on the host. Check that the device name resolves before you start
the container. See [GPU and CUDA setup](../gpu-cuda-setup-guide.md).

To see and control containers in a window, install Podman Desktop:

```bash
flatpak install flathub io.podman_desktop.PodmanDesktop
```

## NCCL and Multi-GPU

For multi-GPU training, NCCL is pre-configured:

```bash
# Check NCCL version
ldconfig -p | grep nccl

# Run multi-GPU benchmark
python3 -c "
import torch
import torch.distributed as dist
dist.init_process_group(backend='nccl')
print(f'NCCL available: {dist.is_nccl_available()}')
"
```

## Development Environment

### Jupyter Lab

```bash
# Install Jupyter
pip install jupyterlab

# Launch (binds to all interfaces for tailnet access)
jupyter lab --ip=0.0.0.0 --no-browser
```

### VS Code with CUDA

```bash
# Install VS Code via Homebrew (pre-installed on TunaOS)
brew install --cask visual-studio-code

# Install CUDA extension
code --install-extension ms-python.python
code --install-extension ms-toolsai.jupyter
```

## Performance Tuning

```bash
# Check GPU power mode
sudo nvidia-smi -pm 1

# Set GPU to maximum performance
sudo nvidia-smi -pl <max-power-watts>

# Monitor GPU usage
watch -n 1 nvidia-smi

# Check memory bandwidth
nvidia-smi --query-gpu=memory.used,memory.free,memory.total --format=csv
```

## Troubleshooting

| Problem | Fix |
|---|---|
| `nvidia-smi` not found | Ensure you're running an `-nvidia` variant: `bootc status` |
| CUDA out of memory | Reduce batch size or check other processes: `nvidia-smi` |
| Container can't see GPU | Add `--device nvidia.com/gpu=all` to `podman run` |
| No GPU in PyTorch | Reinstall PyTorch with CUDA: `pip install torch --index-url https://download.pytorch.org/whl/cu124` |

## See Also

- [System Requirements](../system-requirements.md) — hardware compatibility
- [Download and install](/download) — getting started
- [Managing with Bootc](bootc-usage.md) — variant switching and updates
- [NVIDIA CUDA Documentation](https://docs.nvidia.com/cuda/) — official CUDA docs
