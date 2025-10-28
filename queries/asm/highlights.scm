; General
(label
  [(ident) (word)] @label)

(reg) @variable.builtin

(meta
  kind: (_) @function.builtin)

(instruction
  kind: (_) @function.builtin)

(const
  name: (word) @constant)

(module_def
  name: (_filename) @namespace)

(proc_def
  name: (word) @function)

(struct_def
  name: (word) @type)

(global_def
  (inline_var
    name: (word) @variable))

(var_def
  name: (word) @variable)

(conditional_def
  symbol: (word) @conditional)

(include_def
  filename: (_filename) @string.special)

; Comments
[
  (line_comment)
  (block_comment)
] @comment @spell

; Literals
(int) @number

(float) @number.float

(string) @string

; Keywords
[
  "byte"
  "word"
  "dword"
  "qword"
  "ptr"
  "rel"
  "label"
  "const"
  "module"
  "proc"
  "struct"
  "rstruct"
  "iglobal"
  "uglobal"
  "var"
  "if"
  "used"
  "include"
] @keyword

; Operators & Punctuation
[
  "+"
  "-"
  "*"
  "/"
  "%"
  "|"
  "^"
  "&"
] @operator

[
  "("
  ")"
  "["
  "]"
] @punctuation.bracket

[
  ","
  ":"
  "="
  "."
] @punctuation.delimiter

; Special identifiers
(meta_ident) @variable.special

; Registers
(_reg) @variable.builtin
(address) @variable.builtin
(_fasm_reg) @variable.builtin

; Pointer expressions
(ptr) @variable.builtin

; Sizeof expressions
(sizeof_expr) @function.builtin

; Turing complete expressions
(tc_infix
  op: (_) @operator)
