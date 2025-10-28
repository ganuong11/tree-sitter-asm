const PREC = {
    include_def: 7,
    struct_def:6,
    proc_def:5,
};

const terminator = choice(/\n/,/\r/, ';', '\0');

module.exports = grammar({
    name: 'asm',
    extras: $ => [
        / |\t|\r/,
        $.line_comment,
        $.block_comment,
    ],
    conflicts: $ => [
        [
            $._expr,
            $._tc_expr,
        ],
    ],



    // reserved: {
    //     global: $ => [
    //     'module', 'endmodule', 'proc',
    //     'struct', 'rstruct', 'ends',
    //     'label','if','used',
    //     'iglobal','uglobal','endg',
    //     'var',
    //     ],
    // },


    rules: {
        program: $ => sep(repeat1('\n'), $._item),
        _item: $ =>
            choice(
                $.include_def,
                $.label,
                $.const,
                $.module_def,
                $.proc_def,
                $.struct_def,
                $.struct_field,
                $.instruction,
                $.meta,
                $.global_def,
                $.var_def,
                $.inline_var,
                $.conditional_def,

                // $.return,
                // $.align,
                // $.begin,
                // $.iglobal,
                // $.uglobal,
                // $.endg,
                // $.ends,
                // $.endp,
                // $.endif,
                // $.end,
                // $.endmodule,
            ),

        meta: $ =>
            seq(
                field('kind', $.meta_ident),
                optional(choice(
                    $.ident,
                    seq($.int, repeat(seq(',', $.int))),
                    seq($.float, repeat(seq(',', $.float))),
                    seq($.string, repeat(seq(',', $.string))),
                )),
            )
        ,
        label: $ =>
            choice(
                seq(
                    choice($.meta_ident, alias($.word, $.ident), alias($._ident, $.ident)),
                    ':',
                    optional(seq('(', $.ident, ')')),
                ),
                seq(
                    'label',
                    field('name', $.word),
                ),
            ),
        const: $ => seq('const', field('name', $.word), field('value', $._tc_expr)),

         // FASM module definition
        module_def: $ => seq(
            'module',
            field('name', $._filename),
            //repeat($._item),
            //'endmodule'
        ),

        instruction: $ => seq(field('kind', $.word), choice(sep(',', $._expr), repeat($._tc_expr))),

        // FASM procedure definition
        proc_def: $ => prec(PREC.proc_def,seq(
            'proc',
            field('name', $.word),
            field('param',optional(seq(',', sep(',', $._proc_param))),),
            //terminator,
            //field('local_var',optional(repeat($.struct_field))),
            //'begin',
            // repeat($._item),
            //'endp'
        )),
        _proc_param: $ => seq('.', $.word),

        
        // FASM structure definition
        struct_def: $ => prec(PREC.struct_def,seq(
            choice('struct','rstruct'),
            field('name', $.word),
            //terminator,
            //repeat($.struct_field),
            //'ends'
        )),
        
        struct_field: $ => prec(2,
            seq(
                field('name', $.meta_ident),
                field('type', $.word),
                field('value', choice($.int, $.float, repeat1('?')),
            )
        )),

        // struct_field: $ => prec(2,choice(
        //     seq(
        //         field('name', $.meta_ident),
        //         field('type', $.word),
        //         field('value', choice($.int, $.float, repeat1('?')),
        //     )
        //     ,
        //     seq(
        //         field('name', seq('label .', $.word)),
        //         field('type', $.word),
        //     )
        // ))),


        // FASM global variable definition
        global_def: $ => seq(
            choice('iglobal', 'uglobal'),
            repeat($.inline_var),
            //optional($.var_def),
            //'endg'
        ),

        inline_var: $ => seq(
            field('name', $.word),
            '=',
            field('value', $._tc_expr)
        ),

        // FASM variable definition
        var_def: $ => seq(
            'var',
            field('name', $.word),
            '=',
            field('value', $._tc_expr)
        ),

        // FASM conditional compilation
        conditional_def: $ => seq(
            'if',
            optional('used'),
            field('symbol', $.word),
            // repeat1($._item),
            // 'end',
            // 'if'
        ),

        // FASM include directive
        include_def: $ => prec(PREC.include_def, seq(
            'include',
            field('filename', $._filename)
        )),

        _expr: $ => choice($.ptr, $.ident, $.int, $.string, $.float, $.sizeof_expr),
        ptr: $ =>
            choice(
                seq(
                    optional(seq(choice('byte', 'word', 'dword', 'qword'), 'ptr')),
                    '[',
                    $.reg,
                    optional(seq(choice('+', '-'), choice($.int, $.ident,seq($.word, repeat1(seq('.', $.word)))))), // FASM structured access like TText.Length
                    ']',
                ),
                seq(
                    optional($.int),
                    '(',
                    $.reg,
                    ')',
                ),
                seq(
                    '*',
                    'rel',
                    '[',
                    $.int,
                    ']',
                ),
                // Aarch64
                seq(
                    '[',
                    $.reg,
                    optional(seq(',', $.int)),
                    ']',
                    optional('!'),
                ),
                seq(
                    '[.',
                    $.reg,
                    ']',
                ),
            ),
        // FASM sizeof expression
        sizeof_expr: $ => seq(
            'sizeof',
            '.',
            $.word
        ),
        // Turing Complete
        _tc_expr: $ =>
            choice(
                $.ident,
                $.int,
                $.string,
                $.tc_infix,
                $.sizeof_expr,
            ),
        tc_infix: $ =>
            choice(
                ...[
                    ['+', 0],
                    ['-', 0],
                    ['*', 1],
                    ['/', 1],
                    ['%', 1],
                    ['|', 2],
                    ['^', 3],
                    ['&', 4],
                ].map(([op, p]) =>
                    prec.left(
                        p,
                        seq(field('lhs', $._tc_expr), field('op', op), field('rhs', $._tc_expr)),
                    )
                ),
            ),

        int: $ => {
            const _int = /-?([0-9][0-9_]*|(0x|\$)[0-9A-Fa-f][0-9A-Fa-f_]*|0b[01][01_]*)/
            const _binary = /[01]+b/
            return choice(
                seq('#', token.immediate(_int)),
                _int,
                _binary,  // FASM binary literals like 11000000b
            )
        },
        float: $ => /-?[0-9][0-9_]*\.([0-9][0-9_]*)?/,
        string: $ => /"[^"]*"/,

        word: $ => /[a-zA-Z0-9_]+/,
        _reg: $ => /%?[a-z0-9]+/,
        address: $ => /\$[a-zA-Z0-9_]+/, // GAS x86 address
        reg: $ => choice($._reg, $.word, $.address, $._fasm_reg),
        _fasm_reg: $ => /reg[A-Z][A-Z0-9]*/, // FASM register names like regEAX
        meta_ident: $ => /\.[a-z_]+/,
        _ident: $ => /[a-zA-Z_0-9.]+/,
        ident: $ => choice($._ident, $.meta_ident, $.reg),
        
        line_comment: $ =>
            choice(
                seq('#', token.immediate(/.*/)),
                /(\/\/|;).*/,
            ),
        block_comment: $ =>
            token(seq(
                '/*',
                /[^*]*\*+([^/*][^*]*\*+)*/,
                '/',
            )),
        _filename: $ => /("[^"]*"|'[^']*')/,
        //line: $ =>/[^\n]*\n/,

        // return: $ => token('return'),
        // defined: $ => token('defined'),
        // interface: $ => token('interface'),
        // align: $ => seq(token('align'),$.int),
        //begin: $ => token('begin'),
        // iglobal: $ => token('iglobal'),
        // uglobal: $ => token('uglobal'),
        // endg: $ => token('endg'),
        // ends: $ => token('ends'),
        // endp: $ => token('endp'),
        //end: $ => token('end'),
        // endmodule: $ => token('endmodule'),
        // endif: $ => seq('end','if'),
    },
})

function sep(separator, rule) {
    return optional(seq(rule, repeat(seq(separator, rule)), optional(separator)))
}
