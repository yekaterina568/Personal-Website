package kz.kbtu.portfolio.web;

import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@Controller
public class PageController {
    private static final Set<String> LANGUAGES = Set.of("ru", "en", "tt");
    private static final Map<String, String> SECTION_REDIRECTS = Map.of(
            "education", "education",
            "subjects", "subjects",
            "projects", "projects",
            "interests", "interests",
            "chess", "chess",
            "music", "music",
            "plans", "plans",
            "contact", "contact");

    @GetMapping({"/", "/{lang}/", "/{lang}/index.html"})
    public String home(@PathVariable(required = false) String lang, Model model) {
        if (lang != null && !LANGUAGES.contains(lang)) {
            throw new PageNotFoundException();
        }
        return render(lang, "home", model);
    }

    @GetMapping("/{lang}/{page}.html")
    public String page(@PathVariable String lang, @PathVariable String page, Model model) {
        if (!LANGUAGES.contains(lang)) {
            throw new PageNotFoundException();
        }
        if (page.equals("home")) {
            return "redirect:/" + lang + "/index.html";
        }
        if (SECTION_REDIRECTS.containsKey(page)) {
            return "redirect:/" + lang + "/index.html#" + SECTION_REDIRECTS.get(page);
        }
        if (page.equals("404")) {
            return render(lang, "404", model);
        }
        throw new PageNotFoundException();
    }

    private String render(String lang, String page, Model model) {
        String resolvedLang = lang != null && LANGUAGES.contains(lang) ? lang : "ru";
        model.addAttribute("lang", resolvedLang);
        model.addAttribute("page", page.equals("home") ? "index" : page);
        model.addAttribute("locale", Locale.forLanguageTag(resolvedLang));
        model.addAttribute("languages", LANGUAGES);
        model.addAttribute("assetPrefix", lang == null ? "" : "../");
        return "pages/" + page;
    }
}

