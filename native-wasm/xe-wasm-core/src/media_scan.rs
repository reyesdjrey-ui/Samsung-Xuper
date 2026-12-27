//! Zero-allocation `#![no_std]` video/audio bitstream scanners for MPEG-TS / H.264 / HEVC / AAC.
//! Designed for bit-exact parity with `xe-isobmff-mux.js` (`splitAnnexB`, `splitAdts`, `rbsp`).

/// Strips H.264/HEVC emulation prevention bytes (`00 00 03` -> `00 00`).
pub fn rbsp_strip(src: &[u8], out: &mut [u8]) -> usize {
    let mut r = 0usize;
    let mut zeros = 0u8;
    let mut i = 0usize;
    let max_out = out.len();
    while i < src.len() && r < max_out {
        let b = src[i];
        if zeros == 2 && b == 3 {
            zeros = 0;
        } else {
            out[r] = b;
            r += 1;
            zeros = if b == 0 { zeros.saturating_add(1) } else { 0 };
        }
        i += 1;
    }
    r
}

/// Scans an Annex-B bitstream (`00 00 01` start codes), trims trailing zeros, and writes
/// `(offset, len)` u32 pairs into `out_pairs` for every NAL unit with `len > 1`.
/// Returns number of NAL units written.
pub fn split_annexb(src: &[u8], out_pairs: &mut [u32]) -> i32 {
    let max_nals = out_pairs.len() / 2;
    if max_nals == 0 || src.len() < 3 {
        return 0;
    }
    let mut count = 0usize;
    let mut start: isize = -1;
    let mut i = 0usize;
    let limit = src.len() - 2;

    while i < limit {
        if src[i] == 0 && src[i + 1] == 0 && src[i + 2] == 1 {
            if start >= 0 {
                let s = start as usize;
                let mut e = i;
                while e > s && src[e - 1] == 0 {
                    e -= 1;
                }
                if e > s + 1 && count < max_nals {
                    out_pairs[count * 2] = s as u32;
                    out_pairs[count * 2 + 1] = (e - s) as u32;
                    count += 1;
                }
            }
            start = (i + 3) as isize;
            i += 3;
        } else {
            i += 1;
        }
    }

    if start >= 0 && (start as usize) < src.len() {
        let s = start as usize;
        let mut e = src.len();
        while e > s && src[e - 1] == 0 {
            e -= 1;
        }
        if e > s + 1 && count < max_nals {
            out_pairs[count * 2] = s as u32;
            out_pairs[count * 2 + 1] = (e - s) as u32;
            count += 1;
        }
    }

    count as i32
}

/// Scans an ADTS AAC bitstream, writes `(payload_offset, payload_len)` pairs into `out_pairs`,
/// and writes `[has_cfg, object_type, freq_index, channels]` into `out_cfg[0..4]`.
/// Returns number of ADTS frames written.
pub fn split_adts(src: &[u8], out_pairs: &mut [u32], out_cfg: &mut [u8; 4]) -> i32 {
    out_cfg[0] = 0;
    out_cfg[1] = 0;
    out_cfg[2] = 0;
    out_cfg[3] = 0;

    let max_frames = out_pairs.len() / 2;
    if max_frames == 0 || src.len() < 7 {
        return 0;
    }

    let mut count = 0usize;
    let mut i = 0usize;
    while i + 7 <= src.len() {
        if src[i] != 0xFF || (src[i + 1] & 0xF0) != 0xF0 {
            i += 1;
            continue;
        }
        let no_crc = (src[i + 1] & 1) != 0;
        let object_type = 1 + ((src[i + 2] >> 6) & 3);
        let freq_index = (src[i + 2] >> 2) & 15;
        let channels = ((src[i + 2] & 1) << 2) | ((src[i + 3] >> 6) & 3);
        let frame_len = (((src[i + 3] & 3) as usize) << 11)
            | ((src[i + 4] as usize) << 3)
            | (((src[i + 5] >> 5) & 7) as usize);

        if frame_len < 7 || i + frame_len > src.len() {
            break;
        }
        let hdr_len = if no_crc { 7usize } else { 9usize };
        if frame_len > hdr_len && count < max_frames {
            out_pairs[count * 2] = (i + hdr_len) as u32;
            out_pairs[count * 2 + 1] = (frame_len - hdr_len) as u32;
            count += 1;
        }
        if out_cfg[0] == 0 && freq_index < 13 && channels > 0 {
            out_cfg[0] = 1;
            out_cfg[1] = object_type;
            out_cfg[2] = freq_index;
            out_cfg[3] = channels;
        }
        i += frame_len;
    }

    count as i32
}
