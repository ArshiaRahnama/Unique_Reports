Locales = Locales or {}

function _L(text, ...)
    local l = Locales[(Config_Shared and Config_Shared.Locale) or 'en']
    local s = (l and l.strings and l.strings[text]) or text
    if select('#', ...) > 0 then return s:format(...) end
    return s
end

function UQ_I18N()
    local code = (Config_Shared and Config_Shared.Locale) or 'en'
    local l = Locales[code] or Locales.en or {}
    return { lang = code, dir = l.dir or 'ltr', strings = l.ui or {} }
end
