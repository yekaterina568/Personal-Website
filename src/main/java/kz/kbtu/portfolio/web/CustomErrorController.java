package kz.kbtu.portfolio.web;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class CustomErrorController implements ErrorController {
    @RequestMapping("/error")
    public String handleError(HttpServletRequest request, Model model) {
        Object status = request.getAttribute(RequestDispatcher.ERROR_STATUS_CODE);
        if (status != null && Integer.parseInt(status.toString()) == 404) {
            model.addAttribute("lang", "ru");
            model.addAttribute("page", "404");
            model.addAttribute("languages", java.util.Set.of("ru", "en", "tt"));
            model.addAttribute("assetPrefix", "");
            return "pages/404";
        }
        model.addAttribute("status", status);
        return "pages/404";
    }
}
