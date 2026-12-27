//! Epic+ Key Vault & Secure Memory Wipe.
//! Adapted from `xe-epic-vault-rs` to write directly into caller-provided buffers (thread-safe).

use core::sync::atomic::{compiler_fence, Ordering};

/// Required salt constant ("XE18" in big-endian ASCII).
pub const EPIC_VAULT_SALT: u32 = 0x5845_3138;
pub const EPIC_KEY_LEN: usize = 32;

// 32-byte key split into 4 interleaved masked chunks (never stored in plaintext)
// Decoding formula per byte i in 0..32:
//   raw = chunk[i >> 3][i & 7]
//   mask = (((i as u32).wrapping_mul(73).wrapping_add(0x5A)) ^ 0xA7) as u8
//   byte = raw.rotate_right(((i & 3) + 1) as u32) ^ mask
const C0: [u8; 8] = [0x9B, 0x9D, 0x71, 0x4A, 0xD9, 0x18, 0x96, 0xA9];
const C1: [u8; 8] = [0x6C, 0xA4, 0x2D, 0x9B, 0xAC, 0x3B, 0x66, 0x56];
const C2: [u8; 8] = [0x5C, 0xDB, 0x57, 0x45, 0x3F, 0x17, 0x89, 0x67];
const C3: [u8; 8] = [0x49, 0xA3, 0x28, 0x9C, 0x21, 0x6D, 0x61, 0x6A];

/// Unseals the 32-byte Epic+ key into `out_ptr[0..32]` if `salt == 0x5845_3138`.
/// Returns `32` on success, or negative error code:
/// -1: null out_ptr
/// -2: invalid salt
/// -3: out_cap < 32
pub unsafe fn unseal_key_raw(salt: u32, out_ptr: *mut u8, out_cap: usize) -> i32 {
    if out_ptr.is_null() {
        return -1;
    }
    if out_cap < EPIC_KEY_LEN {
        return -3;
    }
    if salt != EPIC_VAULT_SALT {
        return -2;
    }

    let chunks: [&[u8; 8]; 4] = [&C0, &C1, &C2, &C3];
    let mut i: usize = 0;
    while i < EPIC_KEY_LEN {
        let raw = chunks[i >> 3][i & 7];
        let mask = (((i as u32).wrapping_mul(73).wrapping_add(0x5A)) ^ 0xA7) as u8;
        let rot = ((i & 3) + 1) as u32;
        let b = raw.rotate_right(rot) ^ mask;
        *out_ptr.add(i) = b;
        i += 1;
    }

    EPIC_KEY_LEN as i32
}

/// Securely zeroes `ptr[0..len]` using volatile writes and a compiler fence
/// so the optimizer cannot elide the wipe.
pub unsafe fn secure_wipe_raw(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    let mut i: usize = 0;
    while i < len {
        core::ptr::write_volatile(ptr.add(i), 0);
        i += 1;
    }
    compiler_fence(Ordering::SeqCst);
}

#[inline(always)]
pub fn secure_wipe_slice(buf: &mut [u8]) {
    unsafe {
        secure_wipe_raw(buf.as_mut_ptr(), buf.len());
    }
}
