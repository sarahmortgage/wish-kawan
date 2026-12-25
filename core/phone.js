/**
 * Malaysian-first phone handling. Stored as digits with country code (wa.me format), e.g. 60123456789.
 * Accepts 012-345 6789, 011-2345 6789, +6012…, 6012…, 0060…, and 123456789 (Excel drops the leading 0).
 */

                                                                      

                         
                                                                   
                                 

export function normalizePhone(input        )              {
  // Exported CSVs may carry a leading ' added to stop spreadsheet formulas.
  const raw = input.trim().replace(/^'/, "");
  if (!raw) return { ok: false, error: "Phone number is empty." };
  if (/[^\d\s()+.\-/]/.test(raw)) return { ok: false, error: "Phone number can only contain digits, spaces, + and -." };
  let digits = raw.replace(/\D/g, "");
  const plus = raw.startsWith("+");

  if (!plus) {
    if (digits.startsWith("00")) digits = digits.slice(2);
    else if (digits.startsWith("0")) digits = `60${digits.slice(1)}`;
    else if (/^1\d{8,9}$/.test(digits)) digits = `60${digits}`; // leading 0 lost in Excel
  }

  if (digits.startsWith("60")) {
    const rest = digits.slice(2);
    if (/^1\d{8,9}$/.test(rest)) {
      // 011 numbers have 8 digits after the prefix; other 01x numbers have 7.
      if (rest.startsWith("11") ? rest.length !== 10 : rest.length !== 9)
        return { ok: false, error: "This Malaysian mobile number has the wrong number of digits." };
      return { ok: true, digits, kind: "my-mobile" };
    }
    if (/^[3-9]\d{7,8}$/.test(rest))
      return { ok: true, digits, kind: "my-landline", warning: "Looks like a landline. WhatsApp may not work with this number." };
    return { ok: false, error: "This does not look like a Malaysian phone number." };
  }

  if (digits.length < 8 || digits.length > 15) return { ok: false, error: "Phone number is too short or too long." };
  return { ok: true, digits, kind: "international" };
}

/** Readable form: 012-345 6789, 011-2345 6789, 03-1234 5678, or +44 7700900123. */
export function formatPhone(digits        )         {
  if (!digits.startsWith("60")) return `+${digits}`;
  const local = `0${digits.slice(2)}`;
  if (/^011\d{8}$/.test(local)) return `${local.slice(0, 3)}-${local.slice(3, 7)} ${local.slice(7)}`;
  if (/^01\d{8}$/.test(local)) return `${local.slice(0, 3)}-${local.slice(3, 6)} ${local.slice(6)}`;
  if (/^0[3-9]\d{7,8}$/.test(local)) {
    const area = local.startsWith("03") ? 2 : 3;
    return `${local.slice(0, area)}-${local.slice(area, -4)} ${local.slice(-4)}`;
  }
  return local;
}

/** WhatsApp click-to-chat link (the official, supported way to open a chat with a prefilled message). */
export function whatsappLink(digits        , text        )         {
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
