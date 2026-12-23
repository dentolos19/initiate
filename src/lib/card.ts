/** Groups the digits of a card number in fours while someone types it. */
export function formatCard(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 19)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

/** Puts the slash between month and year while someone types it. */
export function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

/** Checks the length and the Luhn check digit. */
export function isValidCard(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 16 || digits.length > 19) return false;
  return (
    digits
      .split("")
      .reverse()
      .reduce((sum, digit, index) => {
        let number = Number(digit);
        if (index % 2 === 1) {
          number *= 2;
          if (number > 9) number -= 9;
        }
        return sum + number;
      }, 0) %
      10 ===
    0
  );
}

/** A card works until the last day of the month it names. */
export function isValidExpiry(value: string, now = new Date()) {
  const [month, year] = value.replaceAll(" ", "").split("/").map(Number);
  if (!month || month > 12 || !year) return false;
  const expiry = new Date(2000 + year, month);
  return expiry > new Date(now.getFullYear(), now.getMonth());
}
