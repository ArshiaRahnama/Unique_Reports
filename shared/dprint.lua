local enabled = GetConvar('unique_reports_debug', '0') == '1'

function dprint(...)
    if enabled then print(...) end
end
