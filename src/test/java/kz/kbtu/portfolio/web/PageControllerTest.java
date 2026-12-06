package kz.kbtu.portfolio.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class PageControllerTest {
    @Autowired
    private MockMvc mockMvc;

    static List<String[]> pages() {
        return List.of(
                new String[]{"ru", "index"},
                new String[]{"en", "index"},
                new String[]{"tt", "index"});
    }

    static List<String[]> languageSwitches() {
        return List.of(
                new String[]{"ru", "index"}, new String[]{"en", "index"},
                new String[]{"tt", "index"});
    }

    @ParameterizedTest(name = "AC01_{0}_{1}_returns_200")
    @MethodSource("pages")
    void everyPageReturns200InEveryLanguage(String lang, String page) throws Exception {
        mockMvc.perform(get("/" + lang + "/" + page + ".html"))
                .andExpect(status().isOk());
    }

    @ParameterizedTest(name = "AC02_{0}_{1}_has_current_language")
    @MethodSource("pages")
    void everyPageDeclaresLanguageAndOneH1(String lang, String page) throws Exception {
        mockMvc.perform(get("/" + lang + "/" + page + ".html"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("<html lang=\"" + lang + "\"")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("<h1")));
    }

    @ParameterizedTest(name = "AC03_{0}_{1}_keeps_same_page")
    @MethodSource("languageSwitches")
    void languageLinksKeepSamePage(String lang, String page) throws Exception {
        mockMvc.perform(get("/" + lang + "/" + page + ".html"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("ru/" + page + ".html")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("en/" + page + ".html")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("tt/" + page + ".html")));
    }

    @Test
    void AC04_rootRedirectDestinationIsAvailable() throws Exception {
        mockMvc.perform(get("/")).andExpect(status().isOk());
    }

    @Test
    void AC11_legacyHomeUrlRedirectsToCanonicalIndex() throws Exception {
        mockMvc.perform(get("/en/home.html"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/en/index.html"));
    }

    @Test
    void AC05_unknownPageReturns404() throws Exception {
        mockMvc.perform(get("/en/missing.html")).andExpect(status().isNotFound());
    }

    @Test
    void AC14_unknownLanguageReturns404() throws Exception {
        mockMvc.perform(get("/fr/index.html")).andExpect(status().isNotFound());
    }

    @Test
    void AC09_legacySectionsRedirectToSinglePage() throws Exception {
        mockMvc.perform(get("/en/interests.html"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/en/index.html#interests"));
    }

    @Test
    void AC06_custom404PageIsAvailable() throws Exception {
        mockMvc.perform(get("/404.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("404")));
    }

    @Test
    void AC08_homePageContainsInteractiveChessAndMusicSections() throws Exception {
        mockMvc.perform(get("/ru/index.html"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Шахматная партия")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("chess-board")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("chess-promotion")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("chess-moves")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("music-player")))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("music-next")));
    }

    @Test
    void AC10_homePageHasEveryRequiredSectionPersonalPhotoAndNoOwnerTodos() throws Exception {
        var result = mockMvc.perform(get("/en/index.html"))
                .andExpect(status().isOk())
                .andReturn();
        String html = result.getResponse().getContentAsString();
        for (String section : List.of(
                "home", "about", "education", "subjects", "projects",
                "interests", "chess", "music", "plans", "contact")) {
            org.junit.jupiter.api.Assertions.assertTrue(
                    html.contains("id=\"" + section + "\""),
                    "Missing section #" + section);
        }
        org.junit.jupiter.api.Assertions.assertFalse(html.contains("images.unsplash.com"));
        org.junit.jupiter.api.Assertions.assertTrue(html.contains("photo.jpeg"));
        org.junit.jupiter.api.Assertions.assertTrue(html.contains("Listen to the songs I like."));
        org.junit.jupiter.api.Assertions.assertFalse(html.contains("TODO(owner)"));
    }
}
