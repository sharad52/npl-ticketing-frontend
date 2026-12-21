/** Mirrors the server's rules in src/core/security.py::validate_password (backend repo). */
export const PASSWORD_RULES: { id: string; label: string; test: (pw: string) => boolean }[] = [
  { id: "len", label: "8 or more characters", test: (pw) => pw.length >= 8 && pw.length <= 128 },
  { id: "upper", label: "An uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { id: "lower", label: "A lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { id: "digit", label: "A number", test: (pw) => /\d/.test(pw) },
  { id: "symbol", label: "A symbol", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];
