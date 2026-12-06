package kz.kbtu.portfolio.web;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class AllPagesController {
    @GetMapping("/404.html")
    public String notFound(Model model) {
        model.addAttribute("lang", "ru");
        model.addAttribute("page", "404");
        model.addAttribute("languages", java.util.Set.of("ru", "en", "tt"));
        model.addAttribute("assetPrefix", "");
        return "pages/404";
    }
}
