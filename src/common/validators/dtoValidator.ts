export const DTORegExp = {
  NO_SPECIAL_CHARACTERS: {
    regex: /^[a-zA-Z0-9]*$/,
    message: (field: string) => `${field}: No special characters are allowed`,
  },
  ONLY_HYPHEN: {
    regex: /^[a-zA-Z0-9\-]*$/,
    message: (field: string) => `${field}: Only hyphens are allowed`,
  },
  ALLOWED_HY_DOT_SPACE: {
    regex: /^[a-zA-Z0-9\-\.\(\)\:\ ]*$/, 
    message: (field: string) => `${field}: Only hyphens, letters, numbers, periods, parentheses, and spaces are allowed`,
  },
  ONLY_HYPHEN_OR_NA: {
    regex: /^[a-zA-Z0-9\-]*$/,
    message: (field: string) => `${field}: Only hyphens/NA are allowed`,
  },
  ONLY_DOT: {
    regex: /^[a-zA-Z0-9\.]*$/,
    message: (field: string) => `${field}: Only dots are allowed`,
  },
  ONLY_NUMBER: {
    regex: /^[0-9]*$/,
    message: (field: string) => `${field}: Only Numbers are allowed`,
  },
  ONLY_NUMBER_OR_NA: {
    regex: /^[0-9]|NA$/,
    message: (field: string) => `${field}: Only Numbers/NA are allowed`,
  },

  ONLY_LETTERS: {
    regex: /^[a-zA-Z]+$/,
    message: (field: string) => `${field}: Only Letters are allowed`,
  },
  ONLY_LETTERS_AND_WHITESPACE: {
    regex: /^[a-zA-Z ]+$/,
    message: (field: string) =>
      `${field}: Only Letters and whitespaces are allowed`,
  },
  ONLY_ADDRESS: {
    regex: /^(\d{1,}) [a-zA-Z0-9\s]+(\,)? [a-zA-Z]+(\,)? [A-Z]{3} [0-9]{5,6}$/,
    message: (field: string) =>
      `${field}: Only Letters and Numbers are allowed`,
  },
  ONLY_DATE: {
    regex:
      /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4} (?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d\ *$/,
    message: (field: string) => `${field} is not in standard format.`,
  }, 
  ONLY_DATE_FORMAT: {
    regex:
     /^\d{2}\/\d{2}\/\d{4}$/,
    message: (field: string) => `${field} is not in standard format.`,
  }, 
  ONLY_TIME_FORMAT: {
    regex:
     /^\d{2}:\d{2}:\d{2}$/,
    message: (field: string) => `${field} is not in standard format.`,
  },
  ONLY_TIME_WITH_Z: {
    regex:
    /^\d{2}:\d{2}:\d{2}Z$/,
    message: (field: string) => `${field} is not in standard format.`,
  },
  ONLY_DATE_WITH_SLASH: {
    regex: /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/,
    message: (field: string) => `${field} is not in standard format.`,
  },
  ONLY_DATE_WITH_HYPHENE: {
    regex: /^\d{4}-\d{2}-\d{2}$/,
    message: (field: string) => `${field} is not in standard format.`,
  },
  ONLY_LETTERS_WHITESPACE_DASH_FRONTSLASH: {
    regex: /^[a-zA-Z\/ -]+$/,
    message: (field: string) => `${field}: Only Letters are allowed`,
  },
  COM_LETTERS_AND_NUMBERS_NOT_ONLY_NUMBER: {
    regex: /^[a-zA-Z0-9&]+[a-zA-Z0-9\s&]*[a-zA-Z0-9&]+$/,
    message: (field: string) =>
      `${field}: Only Combination Of Letters and Numbers are allowed and Only numbers are not allowed`,
  },
  ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND: {
    regex: /^[a-zA-Z0-9&.,()]+[a-zA-Z0-9\s&.,()]*[a-zA-Z0-9&.,()]+$/,
    message: (field: string) => `${field}: only contain letters, numbers, spaces, and the characters '.', ',', '()'.`,
  },
  ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND_slash_hyphen: {
    regex: /^[a-zA-Z0-9&.,()\/\\-]+[a-zA-Z0-9\s&.,()\/\\-]*[a-zA-Z0-9&.,()\/\\-]+$/,
    message: (field: string) => `${field}: only contain letters, numbers, spaces, and the characters '.', ',', '()', '/', '\\', and '-'.`,
  },
  
  BOTH_LETTER_AND_DIGIT: {
    regex: /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d]+$/,
    message: (field: string) =>
      `${field}: The field must be alphanumeric with at least one letter and one digit.`,
  },
  BOTH_LETTER_DIGIT_HYPHEN_SEMICOLON: {
    regex: /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d-;]+$/,
    message: (field: string) =>
      `${field}:The field must be alphanumeric with at least one letter, one digit,and only hyphens and semicolons are allowed.`,
  },
  BOTH_LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA: {
    regex: /^(?=.*[a-zA-Z])(?=.*\d)[a-zA-Z\d-, ]+$/,
    message: (field: string) =>
      `${field}: The field must be alphanumeric with at least one letter, one digit, only hypens, only spaces and only commas are allowed.`,
  },
  LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA: {
    regex: /^(?=.*[a-zA-Z])[a-zA-Z\d-, ]+$/,
    message: (field: string) =>
      `${field}: The field allows letter, digit, hypens, only and commas are allowed.`,
  },
  ONLY_NUMBER_AND_HYPHEN: {
    regex: /^[0-9\-]*$/,
    message: (field: string) =>
      `${field}: Only numbers and hyphens are allowed`,
  },
  ONLY_NUMBER_AND_DOT: {
    regex: /^[0-9\.]*$/,
    message: (field: string) => `${field}: Only numbers and dots are allowed`,
  }, 
  ONLY_NUMBER_AND_DOT_AND_DECIMAL: {
    regex: /^(0|[1-9]\d*)(\.\d+)?$/,
    message: (field: string) => `${field}: Only numbers and dots and non-negatives are allowed`,
  },
  ONLY_HYPHEN_UNDERSCORE_DOT_AND_SLASH: {
    regex: /^[a-zA-Z0-9._\/-]*$/,
    message: (field: string) => `${field}: Only hyphen,dot,underscore and slash are allowed`,
  },

  PERCENTAGE_STRING: {
    regex: /^(?!^\.)(?=.*\d)[\d\.]*%?$/,
    message: (field: string) =>
      `${field}: Only numbers and percentage sign is allowed`,
  },

  EMAIL_OR_NA: {
    regex: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}|NA*$/,
    message: (field: string) =>
      `${field}:  is not aligned with the standard format. Must be a valid email.`,
  },

  DATE_REG: {
    regex: /^\d{2}\/\d{2}\/\d{4}$/,
    message: (field: string) => `${field}: is not in standard format.`,
  },

  TIME_REG: {
    regex: /^\d{2}:\d{2}:\d{2}$/,
    message: (field: string) => `${field}: is not in standard format.`,
  },
  LETTER_NUMBER_SPACE_DASH_OPEN_BRAC: {
    regex: /^[A-Za-z0-9\s()-]+$/,
  },
  LETTER_NUMBER_SPACE_DASH: {
    regex: /^[\w\s-]+$/,
  },
  LETTER_NUMBER: {
    regex: /^[a-zA-Z0-9]+$/,
  },

};
