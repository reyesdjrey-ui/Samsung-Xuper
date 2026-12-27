//! Core version identification and fast compile-time-table IEEE 802.3 CRC32.

/// Runtime version returned by `xe_version()` to confirm native `.so` load.
pub const XE_CORE_VERSION: u32 = 100;

const fn make_crc32_table() -> [u32; 256] {
    let mut table = [0u32; 256];
    let mut i = 0u32;
    while i < 256 {
        let mut c = i;
        let mut k = 0;
        while k < 8 {
            if (c & 1) != 0 {
                c = 0xEDB8_8320u32 ^ (c >> 1);
            } else {
                c >>= 1;
            }
            k += 1;
        }
        table[i as usize] = c;
        i += 1;
    }
    table
}

const CRC32_TABLE: [u32; 256] = make_crc32_table();

/// Computes standard IEEE 802.3 CRC32 over `data`.
pub fn crc32_slice(data: &[u8]) -> u32 {
    let mut crc: u32 = 0xFFFF_FFFF;
    let mut i = 0usize;
    let len = data.len();
    while i < len {
        let idx = ((crc ^ (data[i] as u32)) & 0xFF) as usize;
        crc = CRC32_TABLE[idx] ^ (crc >> 8);
        i += 1;
    }
    crc ^ 0xFFFF_FFFF
}
