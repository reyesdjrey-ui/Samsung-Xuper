//! Pure-Rust, thread-safe 32-bit T-Table AES-128-CBC (PKCS#7).
//! Adapted from `rust-crypto-wasm` without any global mutable buffers.

use crate::vault::secure_wipe_slice;

const SBOX: [u8; 256] = [
    0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
    0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
    0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
    0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
    0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
    0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
    0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
    0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
    0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
    0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
    0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
    0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
    0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
    0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
    0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
    0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
];

const INV_SBOX: [u8; 256] = [
    0x52, 0x09, 0x6a, 0xd5, 0x30, 0x36, 0xa5, 0x38, 0xbf, 0x40, 0xa3, 0x9e, 0x81, 0xf3, 0xd7, 0xfb,
    0x7c, 0xe3, 0x39, 0x82, 0x9b, 0x2f, 0xff, 0x87, 0x34, 0x8e, 0x43, 0x44, 0xc4, 0xde, 0xe9, 0xcb,
    0x54, 0x7b, 0x94, 0x32, 0xa6, 0xc2, 0x23, 0x3d, 0xee, 0x4c, 0x95, 0x0b, 0x42, 0xfa, 0xc3, 0x4e,
    0x08, 0x2e, 0xa1, 0x66, 0x28, 0xd9, 0x24, 0xb2, 0x76, 0x5b, 0xa2, 0x49, 0x6d, 0x8b, 0xd1, 0x25,
    0x72, 0xf8, 0xf6, 0x64, 0x86, 0x68, 0x98, 0x16, 0xd4, 0xa4, 0x5c, 0xcc, 0x5d, 0x65, 0xb6, 0x92,
    0x6c, 0x70, 0x48, 0x50, 0xfd, 0xed, 0xb9, 0xda, 0x5e, 0x15, 0x46, 0x57, 0xa7, 0x8d, 0x9d, 0x84,
    0x90, 0xd8, 0xab, 0x00, 0x8c, 0xbc, 0xd3, 0x0a, 0xf7, 0xe4, 0x58, 0x05, 0xb8, 0xb3, 0x45, 0x06,
    0xd0, 0x2c, 0x1e, 0x8f, 0xca, 0x3f, 0x0f, 0x02, 0xc1, 0xaf, 0xbd, 0x03, 0x01, 0x13, 0x8a, 0x6b,
    0x3a, 0x91, 0x11, 0x41, 0x4f, 0x67, 0xdc, 0xea, 0x97, 0xf2, 0xcf, 0xce, 0xf0, 0xb4, 0xe6, 0x73,
    0x96, 0xac, 0x74, 0x22, 0xe7, 0xad, 0x35, 0x85, 0xe2, 0xf9, 0x37, 0xe8, 0x1c, 0x75, 0xdf, 0x6e,
    0x47, 0xf1, 0x1a, 0x71, 0x1d, 0x29, 0xc5, 0x89, 0x6f, 0xb7, 0x62, 0x0e, 0xaa, 0x18, 0xbe, 0x1b,
    0xfc, 0x56, 0x3e, 0x4b, 0xc6, 0xd2, 0x79, 0x20, 0x9a, 0xdb, 0xc0, 0xfe, 0x78, 0xcd, 0x5a, 0xf4,
    0x1f, 0xdd, 0xa8, 0x33, 0x88, 0x07, 0xc7, 0x31, 0xb1, 0x12, 0x10, 0x59, 0x27, 0x80, 0xec, 0x5f,
    0x60, 0x51, 0x7f, 0xa9, 0x19, 0xb5, 0x4a, 0x0d, 0x2d, 0xe5, 0x7a, 0x9f, 0x93, 0xc9, 0x9c, 0xef,
    0xa0, 0xe0, 0x3b, 0x4d, 0xae, 0x2a, 0xf5, 0xb0, 0xc8, 0xeb, 0xbb, 0x3c, 0x83, 0x53, 0x99, 0x61,
    0x17, 0x2b, 0x04, 0x7e, 0xba, 0x77, 0xd6, 0x26, 0xe1, 0x69, 0x14, 0x63, 0x55, 0x21, 0x0c, 0x7d,
];

const RCON: [u32; 10] = [
    0x01000000, 0x02000000, 0x04000000, 0x08000000, 0x10000000,
    0x20000000, 0x40000000, 0x80000000, 0x1b000000, 0x36000000,
];

const fn xtime(a: u8) -> u8 {
    (a << 1) ^ (((a >> 7) & 1) * 0x1b)
}

const fn gmul(mut a: u8, mut b: u8) -> u8 {
    let mut p = 0u8;
    let mut i = 0;
    while i < 8 {
        if (b & 1) != 0 {
            p ^= a;
        }
        let hi = a & 0x80;
        a <<= 1;
        if hi != 0 {
            a ^= 0x1b;
        }
        b >>= 1;
        i += 1;
    }
    p
}

const fn make_te0() -> [u32; 256] {
    let mut t = [0u32; 256];
    let mut i = 0;
    while i < 256 {
        let s = SBOX[i];
        let s2 = xtime(s);
        let s3 = s2 ^ s;
        t[i] = ((s2 as u32) << 24) | ((s as u32) << 16) | ((s as u32) << 8) | (s3 as u32);
        i += 1;
    }
    t
}

const fn make_td0() -> [u32; 256] {
    let mut t = [0u32; 256];
    let mut i = 0;
    while i < 256 {
        let s = INV_SBOX[i];
        t[i] = ((gmul(s, 0x0e) as u32) << 24)
            | ((gmul(s, 0x09) as u32) << 16)
            | ((gmul(s, 0x0d) as u32) << 8)
            | (gmul(s, 0x0b) as u32);
        i += 1;
    }
    t
}

const fn rot_table(src: &[u32; 256], shift: u32) -> [u32; 256] {
    let mut t = [0u32; 256];
    let mut i = 0;
    while i < 256 {
        t[i] = src[i].rotate_right(shift);
        i += 1;
    }
    t
}

const TE0: [u32; 256] = make_te0();
const TE1: [u32; 256] = rot_table(&TE0, 8);
const TE2: [u32; 256] = rot_table(&TE0, 16);
const TE3: [u32; 256] = rot_table(&TE0, 24);

const TD0: [u32; 256] = make_td0();
const TD1: [u32; 256] = rot_table(&TD0, 8);
const TD2: [u32; 256] = rot_table(&TD0, 16);
const TD3: [u32; 256] = rot_table(&TD0, 24);

#[inline(always)]
fn get_be32(b: &[u8], off: usize) -> u32 {
    ((b[off] as u32) << 24)
        | ((b[off + 1] as u32) << 16)
        | ((b[off + 2] as u32) << 8)
        | (b[off + 3] as u32)
}

#[inline(always)]
fn put_be32(b: &mut [u8], off: usize, v: u32) {
    b[off] = (v >> 24) as u8;
    b[off + 1] = (v >> 16) as u8;
    b[off + 2] = (v >> 8) as u8;
    b[off + 3] = v as u8;
}

#[inline(always)]
unsafe fn read_be32_ptr(ptr: *const u8, off: usize) -> u32 {
    let b0 = *ptr.add(off) as u32;
    let b1 = *ptr.add(off + 1) as u32;
    let b2 = *ptr.add(off + 2) as u32;
    let b3 = *ptr.add(off + 3) as u32;
    (b0 << 24) | (b1 << 16) | (b2 << 8) | b3
}

#[inline(always)]
unsafe fn write_be32_ptr(ptr: *mut u8, off: usize, v: u32) {
    *ptr.add(off) = (v >> 24) as u8;
    *ptr.add(off + 1) = (v >> 16) as u8;
    *ptr.add(off + 2) = (v >> 8) as u8;
    *ptr.add(off + 3) = v as u8;
}

fn expand_enc_key(key: &[u8; 16]) -> [u32; 44] {
    let mut rk = [0u32; 44];
    rk[0] = get_be32(key, 0);
    rk[1] = get_be32(key, 4);
    rk[2] = get_be32(key, 8);
    rk[3] = get_be32(key, 12);
    let mut i = 0usize;
    while i < 10 {
        let tmp = rk[4 * i + 3];
        let sub = ((SBOX[((tmp >> 16) & 0xff) as usize] as u32) << 24)
            | ((SBOX[((tmp >> 8) & 0xff) as usize] as u32) << 16)
            | ((SBOX[(tmp & 0xff) as usize] as u32) << 8)
            | (SBOX[(tmp >> 24) as usize] as u32);
        rk[4 * i + 4] = rk[4 * i] ^ sub ^ RCON[i];
        rk[4 * i + 5] = rk[4 * i + 1] ^ rk[4 * i + 4];
        rk[4 * i + 6] = rk[4 * i + 2] ^ rk[4 * i + 5];
        rk[4 * i + 7] = rk[4 * i + 3] ^ rk[4 * i + 6];
        i += 1;
    }
    rk
}

fn expand_dec_key(enc: &[u32; 44]) -> [u32; 44] {
    let mut dk = [0u32; 44];
    let mut r = 0usize;
    while r <= 10 {
        let src = (10 - r) * 4;
        let dst = r * 4;
        let mut j = 0usize;
        while j < 4 {
            let mut w = enc[src + j];
            if r > 0 && r < 10 {
                w = TD0[SBOX[(w >> 24) as usize] as usize]
                    ^ TD1[SBOX[((w >> 16) & 0xff) as usize] as usize]
                    ^ TD2[SBOX[((w >> 8) & 0xff) as usize] as usize]
                    ^ TD3[SBOX[(w & 0xff) as usize] as usize];
            }
            dk[dst + j] = w;
            j += 1;
        }
        r += 1;
    }
    dk
}

#[inline(always)]
fn enc_block(
    mut s0: u32,
    mut s1: u32,
    mut s2: u32,
    mut s3: u32,
    rk: &[u32; 44],
) -> (u32, u32, u32, u32) {
    s0 ^= rk[0];
    s1 ^= rk[1];
    s2 ^= rk[2];
    s3 ^= rk[3];
    let mut r = 1usize;
    while r < 10 {
        let o = r * 4;
        let t0 = TE0[(s0 >> 24) as usize]
            ^ TE1[((s1 >> 16) & 0xff) as usize]
            ^ TE2[((s2 >> 8) & 0xff) as usize]
            ^ TE3[(s3 & 0xff) as usize]
            ^ rk[o];
        let t1 = TE0[(s1 >> 24) as usize]
            ^ TE1[((s2 >> 16) & 0xff) as usize]
            ^ TE2[((s3 >> 8) & 0xff) as usize]
            ^ TE3[(s0 & 0xff) as usize]
            ^ rk[o + 1];
        let t2 = TE0[(s2 >> 24) as usize]
            ^ TE1[((s3 >> 16) & 0xff) as usize]
            ^ TE2[((s0 >> 8) & 0xff) as usize]
            ^ TE3[(s1 & 0xff) as usize]
            ^ rk[o + 2];
        let t3 = TE0[(s3 >> 24) as usize]
            ^ TE1[((s0 >> 16) & 0xff) as usize]
            ^ TE2[((s1 >> 8) & 0xff) as usize]
            ^ TE3[(s2 & 0xff) as usize]
            ^ rk[o + 3];
        s0 = t0;
        s1 = t1;
        s2 = t2;
        s3 = t3;
        r += 1;
    }
    let f0 = ((SBOX[(s0 >> 24) as usize] as u32) << 24)
        | ((SBOX[((s1 >> 16) & 0xff) as usize] as u32) << 16)
        | ((SBOX[((s2 >> 8) & 0xff) as usize] as u32) << 8)
        | (SBOX[(s3 & 0xff) as usize] as u32);
    let f1 = ((SBOX[(s1 >> 24) as usize] as u32) << 24)
        | ((SBOX[((s2 >> 16) & 0xff) as usize] as u32) << 16)
        | ((SBOX[((s3 >> 8) & 0xff) as usize] as u32) << 8)
        | (SBOX[(s0 & 0xff) as usize] as u32);
    let f2 = ((SBOX[(s2 >> 24) as usize] as u32) << 24)
        | ((SBOX[((s3 >> 16) & 0xff) as usize] as u32) << 16)
        | ((SBOX[((s0 >> 8) & 0xff) as usize] as u32) << 8)
        | (SBOX[(s1 & 0xff) as usize] as u32);
    let f3 = ((SBOX[(s3 >> 24) as usize] as u32) << 24)
        | ((SBOX[((s0 >> 16) & 0xff) as usize] as u32) << 16)
        | ((SBOX[((s1 >> 8) & 0xff) as usize] as u32) << 8)
        | (SBOX[(s2 & 0xff) as usize] as u32);
    (f0 ^ rk[40], f1 ^ rk[41], f2 ^ rk[42], f3 ^ rk[43])
}

#[inline(always)]
fn dec_block(
    mut s0: u32,
    mut s1: u32,
    mut s2: u32,
    mut s3: u32,
    dk: &[u32; 44],
) -> (u32, u32, u32, u32) {
    s0 ^= dk[0];
    s1 ^= dk[1];
    s2 ^= dk[2];
    s3 ^= dk[3];
    let mut r = 1usize;
    while r < 10 {
        let o = r * 4;
        let t0 = TD0[(s0 >> 24) as usize]
            ^ TD1[((s3 >> 16) & 0xff) as usize]
            ^ TD2[((s2 >> 8) & 0xff) as usize]
            ^ TD3[(s1 & 0xff) as usize]
            ^ dk[o];
        let t1 = TD0[(s1 >> 24) as usize]
            ^ TD1[((s0 >> 16) & 0xff) as usize]
            ^ TD2[((s3 >> 8) & 0xff) as usize]
            ^ TD3[(s2 & 0xff) as usize]
            ^ dk[o + 1];
        let t2 = TD0[(s2 >> 24) as usize]
            ^ TD1[((s1 >> 16) & 0xff) as usize]
            ^ TD2[((s0 >> 8) & 0xff) as usize]
            ^ TD3[(s3 & 0xff) as usize]
            ^ dk[o + 2];
        let t3 = TD0[(s3 >> 24) as usize]
            ^ TD1[((s2 >> 16) & 0xff) as usize]
            ^ TD2[((s1 >> 8) & 0xff) as usize]
            ^ TD3[(s0 & 0xff) as usize]
            ^ dk[o + 3];
        s0 = t0;
        s1 = t1;
        s2 = t2;
        s3 = t3;
        r += 1;
    }
    let f0 = ((INV_SBOX[(s0 >> 24) as usize] as u32) << 24)
        | ((INV_SBOX[((s3 >> 16) & 0xff) as usize] as u32) << 16)
        | ((INV_SBOX[((s2 >> 8) & 0xff) as usize] as u32) << 8)
        | (INV_SBOX[(s1 & 0xff) as usize] as u32);
    let f1 = ((INV_SBOX[(s1 >> 24) as usize] as u32) << 24)
        | ((INV_SBOX[((s0 >> 16) & 0xff) as usize] as u32) << 16)
        | ((INV_SBOX[((s3 >> 8) & 0xff) as usize] as u32) << 8)
        | (INV_SBOX[(s2 & 0xff) as usize] as u32);
    let f2 = ((INV_SBOX[(s2 >> 24) as usize] as u32) << 24)
        | ((INV_SBOX[((s1 >> 16) & 0xff) as usize] as u32) << 16)
        | ((INV_SBOX[((s0 >> 8) & 0xff) as usize] as u32) << 8)
        | (INV_SBOX[(s3 & 0xff) as usize] as u32);
    let f3 = ((INV_SBOX[(s3 >> 24) as usize] as u32) << 24)
        | ((INV_SBOX[((s2 >> 16) & 0xff) as usize] as u32) << 16)
        | ((INV_SBOX[((s1 >> 8) & 0xff) as usize] as u32) << 8)
        | (INV_SBOX[(s0 & 0xff) as usize] as u32);
    (f0 ^ dk[40], f1 ^ dk[41], f2 ^ dk[42], f3 ^ dk[43])
}

#[inline(always)]
fn wipe_u32_44(arr: &mut [u32; 44]) {
    let mut i = 0;
    while i < 44 {
        unsafe {
            core::ptr::write_volatile(arr.as_mut_ptr().add(i), 0);
        }
        i += 1;
    }
    core::sync::atomic::compiler_fence(core::sync::atomic::Ordering::SeqCst);
}

/// Encrypts `data_ptr[0..data_len]` using AES-128-CBC with PKCS#7 padding into `out_ptr[0..out_cap]`.
/// Safe for concurrent calls and supports in-place encryption (`data_ptr == out_ptr`).
/// Returns encrypted length (>= 16) on success, or negative error code:
/// -1: null pointer
/// -2: data_len exceeds safe i32 limit
/// -3: out_cap too small
pub unsafe fn cbc_encrypt_raw(
    key_ptr: *const u8,
    iv_ptr: *const u8,
    data_ptr: *const u8,
    data_len: usize,
    out_ptr: *mut u8,
    out_cap: usize,
) -> i32 {
    if key_ptr.is_null() || iv_ptr.is_null() || out_ptr.is_null() {
        return -1;
    }
    if data_len > 0 && data_ptr.is_null() {
        return -1;
    }
    let max_in = (i32::MAX as usize) - 16;
    if data_len > max_in {
        return -2;
    }
    let pad = 16 - (data_len % 16);
    let total = data_len + pad;
    if out_cap < total {
        return -3;
    }

    let mut key = [0u8; 16];
    let mut k = 0;
    while k < 16 {
        key[k] = *key_ptr.add(k);
        k += 1;
    }
    let mut rk = expand_enc_key(&key);
    secure_wipe_slice(&mut key);

    let mut p0 = read_be32_ptr(iv_ptr, 0);
    let mut p1 = read_be32_ptr(iv_ptr, 4);
    let mut p2 = read_be32_ptr(iv_ptr, 8);
    let mut p3 = read_be32_ptr(iv_ptr, 12);

    let full_len = data_len & !15usize;
    let mut pos = 0usize;
    while pos < full_len {
        let b0 = read_be32_ptr(data_ptr, pos);
        let b1 = read_be32_ptr(data_ptr, pos + 4);
        let b2 = read_be32_ptr(data_ptr, pos + 8);
        let b3 = read_be32_ptr(data_ptr, pos + 12);
        let (c0, c1, c2, c3) = enc_block(b0 ^ p0, b1 ^ p1, b2 ^ p2, b3 ^ p3, &rk);
        write_be32_ptr(out_ptr, pos, c0);
        write_be32_ptr(out_ptr, pos + 4, c1);
        write_be32_ptr(out_ptr, pos + 8, c2);
        write_be32_ptr(out_ptr, pos + 12, c3);
        p0 = c0;
        p1 = c1;
        p2 = c2;
        p3 = c3;
        pos += 16;
    }

    // Final block with PKCS#7 padding
    let mut last = [pad as u8; 16];
    let rem = data_len - full_len;
    let mut j = 0usize;
    while j < rem {
        last[j] = *data_ptr.add(full_len + j);
        j += 1;
    }
    let (c0, c1, c2, c3) = enc_block(
        get_be32(&last, 0) ^ p0,
        get_be32(&last, 4) ^ p1,
        get_be32(&last, 8) ^ p2,
        get_be32(&last, 12) ^ p3,
        &rk,
    );
    write_be32_ptr(out_ptr, full_len, c0);
    write_be32_ptr(out_ptr, full_len + 4, c1);
    write_be32_ptr(out_ptr, full_len + 8, c2);
    write_be32_ptr(out_ptr, full_len + 12, c3);

    secure_wipe_slice(&mut last);
    wipe_u32_44(&mut rk);

    total as i32
}

/// Decrypts `data_ptr[0..data_len]` using AES-128-CBC with PKCS#7 unpadding into `out_ptr[0..out_cap]`.
/// Safe for concurrent calls and supports in-place decryption (`data_ptr == out_ptr`).
/// Returns plaintext length (>= 0) on success, or negative error code:
/// -1: null pointer
/// -2: invalid ciphertext length (0, not multiple of 16, or > i32::MAX)
/// -3: out_cap too small
/// -4: invalid PKCS#7 padding
pub unsafe fn cbc_decrypt_raw(
    key_ptr: *const u8,
    iv_ptr: *const u8,
    data_ptr: *const u8,
    data_len: usize,
    out_ptr: *mut u8,
    out_cap: usize,
) -> i32 {
    if key_ptr.is_null() || iv_ptr.is_null() || data_ptr.is_null() || out_ptr.is_null() {
        return -1;
    }
    if data_len == 0 || (data_len % 16) != 0 || data_len > (i32::MAX as usize) {
        return -2;
    }

    let mut key = [0u8; 16];
    let mut k = 0;
    while k < 16 {
        key[k] = *key_ptr.add(k);
        k += 1;
    }
    let mut ek = expand_enc_key(&key);
    let mut dk = expand_dec_key(&ek);
    secure_wipe_slice(&mut key);
    wipe_u32_44(&mut ek);

    let mut p0 = read_be32_ptr(iv_ptr, 0);
    let mut p1 = read_be32_ptr(iv_ptr, 4);
    let mut p2 = read_be32_ptr(iv_ptr, 8);
    let mut p3 = read_be32_ptr(iv_ptr, 12);

    let last_pos = data_len - 16;
    if out_cap < last_pos {
        wipe_u32_44(&mut dk);
        return -3;
    }

    let mut pos = 0usize;
    while pos < last_pos {
        let c0 = read_be32_ptr(data_ptr, pos);
        let c1 = read_be32_ptr(data_ptr, pos + 4);
        let c2 = read_be32_ptr(data_ptr, pos + 8);
        let c3 = read_be32_ptr(data_ptr, pos + 12);
        let (d0, d1, d2, d3) = dec_block(c0, c1, c2, c3, &dk);
        write_be32_ptr(out_ptr, pos, d0 ^ p0);
        write_be32_ptr(out_ptr, pos + 4, d1 ^ p1);
        write_be32_ptr(out_ptr, pos + 8, d2 ^ p2);
        write_be32_ptr(out_ptr, pos + 12, d3 ^ p3);
        p0 = c0;
        p1 = c1;
        p2 = c2;
        p3 = c3;
        pos += 16;
    }

    // Decrypt last block onto stack to validate PKCS#7 padding before writing to output
    let c0 = read_be32_ptr(data_ptr, last_pos);
    let c1 = read_be32_ptr(data_ptr, last_pos + 4);
    let c2 = read_be32_ptr(data_ptr, last_pos + 8);
    let c3 = read_be32_ptr(data_ptr, last_pos + 12);
    let (d0, d1, d2, d3) = dec_block(c0, c1, c2, c3, &dk);
    wipe_u32_44(&mut dk);

    let mut last_plain = [0u8; 16];
    put_be32(&mut last_plain, 0, d0 ^ p0);
    put_be32(&mut last_plain, 4, d1 ^ p1);
    put_be32(&mut last_plain, 8, d2 ^ p2);
    put_be32(&mut last_plain, 12, d3 ^ p3);

    let pad = last_plain[15] as usize;
    let mut bad: u8 = if pad == 0 || pad > 16 { 1 } else { 0 };
    // Constant-time scan over all 16 bytes of the last block
    let start_pad = if pad <= 16 { 16 - pad } else { 16 };
    let mut idx = 0usize;
    while idx < 16 {
        if idx >= start_pad {
            bad |= last_plain[idx] ^ (pad as u8);
        }
        idx += 1;
    }

    if bad != 0 {
        secure_wipe_slice(&mut last_plain);
        if out_ptr as *const u8 != data_ptr && last_pos > 0 {
            crate::vault::secure_wipe_raw(out_ptr, last_pos);
        }
        return -4;
    }

    let plain_len = data_len - pad;
    if out_cap < plain_len {
        secure_wipe_slice(&mut last_plain);
        if out_ptr as *const u8 != data_ptr && last_pos > 0 {
            crate::vault::secure_wipe_raw(out_ptr, last_pos);
        }
        return -3;
    }

    let rem = 16 - pad;
    let mut j = 0usize;
    while j < rem {
        *out_ptr.add(last_pos + j) = last_plain[j];
        j += 1;
    }
    secure_wipe_slice(&mut last_plain);

    plain_len as i32
}
