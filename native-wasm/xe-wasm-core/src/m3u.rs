//! Ultra-fast, zero-allocation M3U / M3U8 playlist scanner and parser.

/// Zero-copy span describing one playlist entry inside the original M3U byte buffer.
#[repr(C)]
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub struct XeM3uEntrySpan {
    /// Byte offset of the `#EXTINF` line (0 if no `#EXTINF` preceded this URL).
    pub extinf_offset: u32,
    /// Byte length of the `#EXTINF` line (0 if absent).
    pub extinf_len: u32,
    /// Byte offset of the trimmed stream URL line.
    pub url_offset: u32,
    /// Byte length of the trimmed stream URL line.
    pub url_len: u32,
}

#[inline(always)]
fn is_ascii_ws(b: u8) -> bool {
    b == b' ' || b == b'\t' || b == b'\r' || b == b'\n'
}

#[inline(always)]
fn trim_line_bounds(buf: &[u8], mut start: usize, mut end: usize) -> (usize, usize) {
    while start < end && is_ascii_ws(buf[start]) {
        start += 1;
    }
    while end > start && is_ascii_ws(buf[end - 1]) {
        end -= 1;
    }
    (start, end)
}

#[inline(always)]
fn starts_with_bytes(buf: &[u8], start: usize, end: usize, prefix: &[u8]) -> bool {
    let len = end - start;
    if len < prefix.len() {
        return false;
    }
    let mut i = 0;
    while i < prefix.len() {
        if buf[start + i] != prefix[i] {
            return false;
        }
        i += 1;
    }
    true
}

#[inline(always)]
fn strip_utf8_bom(buf: &[u8], start: usize, end: usize) -> usize {
    if end - start >= 3
        && buf[start] == 0xEF
        && buf[start + 1] == 0xBB
        && buf[start + 2] == 0xBF
    {
        start + 3
    } else {
        start
    }
}

/// Counts playable stream entries (non-empty, non-comment lines) in an M3U/M3U8 buffer.
pub fn count_entries(buf: &[u8]) -> i32 {
    let len = buf.len();
    if len == 0 {
        return 0;
    }
    let mut count: i32 = 0;
    let mut pos: usize = strip_utf8_bom(buf, 0, len);

    while pos < len {
        let line_start = pos;
        while pos < len && buf[pos] != b'\n' {
            pos += 1;
        }
        let line_end = pos;
        if pos < len && buf[pos] == b'\n' {
            pos += 1;
        }

        let (s, e) = trim_line_bounds(buf, line_start, line_end);
        if s < e && buf[s] != b'#' {
            if count < i32::MAX {
                count += 1;
            }
        }
    }
    count
}

/// Validates whether a buffer looks like a valid M3U/M3U8 playlist.
/// Returns `1` if valid (`#EXTM3U` header, `#EXTINF:` tag, or `http://`/`https://` URL line), `0` otherwise.
pub fn is_valid_m3u(buf: &[u8]) -> i32 {
    let len = buf.len();
    if len == 0 {
        return 0;
    }
    let mut pos: usize = strip_utf8_bom(buf, 0, len);
    let mut lines_checked = 0usize;

    while pos < len && lines_checked < 64 {
        let line_start = pos;
        while pos < len && buf[pos] != b'\n' {
            pos += 1;
        }
        let line_end = pos;
        if pos < len && buf[pos] == b'\n' {
            pos += 1;
        }

        let (s, e) = trim_line_bounds(buf, line_start, line_end);
        if s == e {
            continue;
        }
        lines_checked += 1;
        if starts_with_bytes(buf, s, e, b"#EXTM3U")
            || starts_with_bytes(buf, s, e, b"#EXTINF:")
            || starts_with_bytes(buf, s, e, b"http://")
            || starts_with_bytes(buf, s, e, b"https://")
        {
            return 1;
        }
    }
    0
}

/// Parses up to `out_entries.len()` M3U entries into zero-copy byte spans (`#EXTINF` + URL).
/// Returns the number of entries written.
pub fn parse_entries(buf: &[u8], out_entries: &mut [XeM3uEntrySpan]) -> i32 {
    let len = buf.len();
    if len == 0 || out_entries.is_empty() {
        return 0;
    }

    let mut written: usize = 0;
    let max_out = out_entries.len().min(i32::MAX as usize);
    let mut pos: usize = strip_utf8_bom(buf, 0, len);

    let mut pending_extinf_off: u32 = 0;
    let mut pending_extinf_len: u32 = 0;

    while pos < len && written < max_out {
        let line_start = pos;
        while pos < len && buf[pos] != b'\n' {
            pos += 1;
        }
        let line_end = pos;
        if pos < len && buf[pos] == b'\n' {
            pos += 1;
        }

        let (s, e) = trim_line_bounds(buf, line_start, line_end);
        if s == e {
            continue;
        }

        if buf[s] == b'#' {
            if starts_with_bytes(buf, s, e, b"#EXTINF:") {
                if s <= (u32::MAX as usize) && (e - s) <= (u32::MAX as usize) {
                    pending_extinf_off = s as u32;
                    pending_extinf_len = (e - s) as u32;
                }
            }
            continue;
        }

        if s <= (u32::MAX as usize) && (e - s) <= (u32::MAX as usize) {
            out_entries[written] = XeM3uEntrySpan {
                extinf_offset: pending_extinf_off,
                extinf_len: pending_extinf_len,
                url_offset: s as u32,
                url_len: (e - s) as u32,
            };
            written += 1;
        }
        pending_extinf_off = 0;
        pending_extinf_len = 0;
    }

    written as i32
}

/// Extracts the quoted value of an attribute `key="value"` inside an `#EXTINF` line.
/// Returns byte length copied into `out` (>= 0), or:
/// -2: attribute not found
/// -3: output buffer too small
pub fn extract_attr(extinf: &[u8], key: &[u8], out: &mut [u8]) -> i32 {
    if key.is_empty() || extinf.len() < key.len() + 2 {
        return -2;
    }
    let limit = extinf.len() - key.len() - 1;
    let mut i = 0usize;
    while i < limit {
        // Match key followed by `="`
        let mut matched = true;
        let mut j = 0usize;
        while j < key.len() {
            if extinf[i + j] != key[j] {
                matched = false;
                break;
            }
            j += 1;
        }
        if matched && extinf[i + key.len()] == b'=' && extinf[i + key.len() + 1] == b'"' {
            // Ensure word boundary before key (space, tab, colon, or comma)
            let boundary_ok = i == 0
                || extinf[i - 1] == b' '
                || extinf[i - 1] == b'\t'
                || extinf[i - 1] == b','
                || extinf[i - 1] == b':';
            if boundary_ok {
                let val_start = i + key.len() + 2;
                let mut val_end = val_start;
                while val_end < extinf.len() && extinf[val_end] != b'"' {
                    val_end += 1;
                }
                if val_end >= extinf.len() {
                    return -2; // Unterminated quote
                }
                let val_len = val_end - val_start;
                if val_len > out.len() || val_len > (i32::MAX as usize) {
                    return -3;
                }
                let mut c = 0usize;
                while c < val_len {
                    out[c] = extinf[val_start + c];
                    c += 1;
                }
                return val_len as i32;
            }
        }
        i += 1;
    }
    -2
}
