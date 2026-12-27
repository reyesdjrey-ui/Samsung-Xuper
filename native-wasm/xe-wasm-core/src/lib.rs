//! `xe-wasm-core`: Pure `#![no_std]` Rust WebAssembly accelerator for Xuper Eclectic WGT.
//! Provides zero-GC SHA-256, MD5, CRC32, AES-128-CBC, Epic+ Vault, and M3U parser.

#![no_std]

pub mod aes128;
pub mod hash;
pub mod m3u;
pub mod media_scan;
pub mod sha256_md5;
pub mod vault;

use m3u::XeM3uEntrySpan;

#[panic_handler]
fn panic(_info: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

const WORK_CAP: usize = 256 * 1024;
const OUT_CAP: usize = 64 * 1024;
const SPAN_CAP: usize = 4096;

static mut WORK_BUF: [u8; WORK_CAP] = [0u8; WORK_CAP];
static mut OUT_BUF: [u8; OUT_CAP] = [0u8; OUT_CAP];
static mut KEY_BUF: [u8; 16] = [0u8; 16];
static mut IV_BUF: [u8; 16] = [0u8; 16];
static mut SPAN_BUF: [XeM3uEntrySpan; SPAN_CAP] = [XeM3uEntrySpan {
    extinf_offset: 0,
    extinf_len: 0,
    url_offset: 0,
    url_len: 0,
}; SPAN_CAP];

#[no_mangle]
pub extern "C" fn xe_version() -> u32 {
    300
}

#[no_mangle]
pub extern "C" fn work_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(WORK_BUF) as *mut u8
}

#[no_mangle]
pub extern "C" fn work_cap() -> usize {
    WORK_CAP
}

#[no_mangle]
pub extern "C" fn out_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(OUT_BUF) as *mut u8
}

#[no_mangle]
pub extern "C" fn out_cap() -> usize {
    OUT_CAP
}

#[no_mangle]
pub extern "C" fn key_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(KEY_BUF) as *mut u8
}

#[no_mangle]
pub extern "C" fn iv_ptr() -> *mut u8 {
    core::ptr::addr_of_mut!(IV_BUF) as *mut u8
}

#[no_mangle]
pub extern "C" fn span_ptr() -> *mut XeM3uEntrySpan {
    core::ptr::addr_of_mut!(SPAN_BUF) as *mut XeM3uEntrySpan
}

#[no_mangle]
pub extern "C" fn span_cap() -> usize {
    SPAN_CAP
}

#[no_mangle]
pub extern "C" fn xe_sha256(len: usize) -> i32 {
    if len > WORK_CAP {
        return -1;
    }
    let data = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    let mut digest = [0u8; 32];
    sha256_md5::sha256(data, &mut digest);
    unsafe {
        core::ptr::copy_nonoverlapping(digest.as_ptr(), out_ptr(), 32);
    }
    32
}

#[no_mangle]
pub extern "C" fn xe_md5(len: usize) -> i32 {
    if len > WORK_CAP {
        return -1;
    }
    let data = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    let mut digest = [0u8; 16];
    sha256_md5::md5(data, &mut digest);
    unsafe {
        core::ptr::copy_nonoverlapping(digest.as_ptr(), out_ptr(), 16);
    }
    16
}

#[no_mangle]
pub extern "C" fn xe_crc32(len: usize) -> u32 {
    if len == 0 || len > WORK_CAP {
        return 0;
    }
    let data = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    hash::crc32_slice(data)
}

#[no_mangle]
pub extern "C" fn xe_aes128_cbc_encrypt(len: usize) -> i32 {
    if len > OUT_CAP.saturating_sub(16) || len > WORK_CAP {
        return -3;
    }
    unsafe {
        aes128::cbc_encrypt_raw(
            key_ptr() as *const u8,
            iv_ptr() as *const u8,
            work_ptr() as *const u8,
            len,
            out_ptr(),
            OUT_CAP,
        )
    }
}

#[no_mangle]
pub extern "C" fn xe_aes128_cbc_decrypt(len: usize) -> i32 {
    if len == 0 || len > WORK_CAP || len > OUT_CAP {
        return -2;
    }
    unsafe {
        aes128::cbc_decrypt_raw(
            key_ptr() as *const u8,
            iv_ptr() as *const u8,
            work_ptr() as *const u8,
            len,
            out_ptr(),
            OUT_CAP,
        )
    }
}

#[no_mangle]
pub extern "C" fn xe_epic_unseal_key(salt: u32) -> i32 {
    unsafe { vault::unseal_key_raw(salt, out_ptr(), 32) }
}

#[no_mangle]
pub extern "C" fn xe_secure_wipe_out(len: usize) {
    let n = if len > OUT_CAP { OUT_CAP } else { len };
    unsafe { vault::secure_wipe_raw(out_ptr(), n) }
}

#[no_mangle]
pub extern "C" fn xe_m3u_parse(len: usize) -> i32 {
    if len == 0 || len > WORK_CAP {
        return 0;
    }
    let data = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    let spans = unsafe { core::slice::from_raw_parts_mut(span_ptr(), SPAN_CAP) };
    m3u::parse_entries(data, spans)
}

#[no_mangle]
pub extern "C" fn xe_rbsp(len: usize) -> i32 {
    if len == 0 || len > WORK_CAP || len > OUT_CAP {
        return -1;
    }
    let src = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    let dst = unsafe { core::slice::from_raw_parts_mut(out_ptr(), OUT_CAP) };
    media_scan::rbsp_strip(src, dst) as i32
}

#[no_mangle]
pub extern "C" fn xe_split_annexb(len: usize) -> i32 {
    if len < 3 || len > WORK_CAP {
        return 0;
    }
    let src = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    let pairs = unsafe { core::slice::from_raw_parts_mut(span_ptr() as *mut u32, SPAN_CAP * 4) };
    media_scan::split_annexb(src, pairs)
}

#[no_mangle]
pub extern "C" fn xe_split_adts(len: usize) -> i32 {
    if len < 7 || len > WORK_CAP {
        return 0;
    }
    let src = unsafe { core::slice::from_raw_parts(work_ptr() as *const u8, len) };
    let pairs = unsafe { core::slice::from_raw_parts_mut(span_ptr() as *mut u32, SPAN_CAP * 4) };
    let mut cfg = [0u8; 4];
    let n = media_scan::split_adts(src, pairs, &mut cfg);
    unsafe {
        core::ptr::copy_nonoverlapping(cfg.as_ptr(), out_ptr(), 4);
    }
    n
}
