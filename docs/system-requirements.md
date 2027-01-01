---
sidebar_position: 8
---

# System Requirements

Before you install TunaOS, make sure that your system obeys these
requirements.

## Hardware Requirements

### Minimum Requirements

| Component | Specification |
|-----------|---------------|
| **Processor** | x86_64 (64-bit Intel/AMD) or ARM64 |
| **Memory** | 4 GB RAM |
| **Storage** | 20 GB free disk space |
| **Graphics** | Integrated graphics or discrete GPU |
| **Network** | Internet connection for initial setup |

### Recommended Requirements

| Component | Specification |
|-----------|---------------|
| **Processor** | x86_64 or ARM64 with 2+ cores |
| **Memory** | 8 GB RAM or more |
| **Storage** | 50 GB+ SSD storage |
| **Graphics** | Dedicated GPU (for NVIDIA variant) |
| **Network** | Broadband internet connection |

## Architecture Support

### x86_64 (Standard)
- Modern Intel and AMD 64-bit processors
- Most common desktop and laptop systems
- Full feature support

### x86_64_v2 (Legacy Compatibility)
- Older CPUs from before 2013
- Available for Albacore and Yellowfin variants
- Performance is a little lower

### ARM64
- Raspberry Pi 4 and newer
- Other ARM64 single-board computers
- Modern ARM-based laptops and desktops
- The installer tests run on x86_64 only. No installer test covers an ARM64
  image yet.

### Apple Silicon Macs
TunaOS is **not available yet** for Macs with an Apple chip (M1 and newer).
An installer for M1 and M2 Macs is in development. See
[Apple Silicon Macs](apple-silicon.md).

## Storage Considerations

### Disk Space Usage
- **Base installation**: ~15-20 GB
- **With applications**: 25-30 GB in usual conditions
- **Developer tools**: +5-10 GB
- **Graphics tools** (NVIDIA variant): +10-15 GB

### Storage Types
- **SSD recommended**: Better performance and responsiveness
- **HDD supported**: Minimum 7200 RPM for acceptable performance
- **NVMe**: The best performance for development work

## Memory Requirements by Variant

### Regular Edition
- **Minimum**: 4 GB RAM
- **Recommended**: 8 GB RAM
- **Best**: 16 GB or more of RAM

### NVIDIA (NVIDIA drivers + CUDA)
- **Minimum**: 8 GB RAM
- **Recommended**: 16 GB RAM
- **Best**: 32 GB or more of RAM, for AI and ML work

## Graphics Requirements

### Render node
The niri desktop and the xfwl4 compositor of Brussels need a GPU render node.
Every real GPU has one. A virtual machine has one only with a virtual GPU with
3D, such as `virtio-gpu` with `virgl`. Without it, the live session shows a
black screen. Most other desktops started in our hosted tests without a GPU.

### Integrated Graphics
- Intel HD Graphics 4000 or newer
- AMD Radeon R5/R7 series or newer

### Discrete Graphics

#### For Regular Variants
- Any modern GPU with open-source drivers
- NVIDIA cards (with nouveau drivers)
- AMD Radeon cards (with AMDGPU drivers)

#### For NVIDIA Variant
- **NVIDIA GPU**: GeForce GTX 16 series, RTX 20 series or newer. See [GPU compatibility](./gpu-cuda-setup-guide.md#gpu-compatibility)
- CUDA support for AI/ML applications
- Minimum 4 GB VRAM for graphics work
- 8 GB+ VRAM recommended for AI/ML

## Network Requirements

### Installation
- The native installer copies the system from the medium. The medium holds a
  fixed set of Flatpak apps. We did not test an install with the network
  blocked.
- Internet connection required for:
  - Updates after the install
  - More Flatpak applications
  - Homebrew package downloads

### Bandwidth Recommendations
- **Minimum**: 10 Mbps for comfortable updates
- **Recommended**: 25 Mbps+ for development workflows
- **Best**: 100 Mbps or more, for work with containers

## UEFI/BIOS Requirements

### Supported Boot Methods
- **UEFI**: required. The USB installer starts in UEFI mode only.
- **Legacy BIOS** (or "CSM"): not supported

### Security Features
- **Secure Boot**: Supported. See the [Secure Boot & UEFI Guide](secure-boot.md).
- **TPM**: Optional but recommended. The installer encrypts the disk by
  default. A TPM 2.0 chip unlocks it at each start, if Secure Boot is on.
  Without a TPM, or with Secure Boot off, you type a passphrase at each start.
  The recovery key works in both cases.
- **Intel TXT/AMD SVM**: Supported for virtualization

## Compatibility Notes

### Supported Hardware
- Most standard PC hardware from 2013 onwards
- Macs with an Intel processor. See
  [Start your computer from the USB stick](install-guide/start-from-usb.mdx) for the
  Mac steps and the limits on T2 Macs.
- Many ARM single-board computers

### Known Limitations
- Old hardware can need the x86_64_v2 variants
- Some proprietary hardware may need additional drivers
- WiFi adapters may need firmware packages

### Virtualization
- **Hypervisors**: VMware, VirtualBox, QEMU/KVM, Parallels
- **Minimum VM specs**: 4 GB RAM, 25 GB disk
- **Recommended VM specs**: 8 GB RAM, 50 GB disk

The recommended first step is to test TunaOS in a VM. See
[Test TunaOS in a VM](./tunaos/evaluating-in-a-vm.md) for a QEMU/KVM
walkthrough.

## Before Installation

### Checklist
- [ ] Verify hardware compatibility
- [ ] Back up important data. The installer erases the full drive.
- [ ] Check internet connection
- [ ] Get a USB stick with 32 GB or more. The writer app erases everything on it.
- [ ] Make the USB installer: see [Download and install](/download)

### Choosing Your Variant
Read [the variant guide](choosing-a-variant.md). It shows what each variant is
for and what the installer tests found. Ask in the
[Matrix chat](https://matrix.to/#/%23tunaos:reilly.asia) if you need help with
the choice.
