"""Start the browser for a test."""

# Playwright's WebKit on Windows sometimes stops giving a page animation frames while its timers go on, and a click
# waits for two frames. A style change on the page brings them back, so make one four times a second. Nothing uses --tick.
AWAKE = "setInterval(() => document.documentElement?.style.setProperty('--tick', performance.now()), 250);"


def launch(playwright, name):
    browser = getattr(playwright, name).launch()
    if name == "webkit":
        def awake(create):
            def created(**options):
                made = create(**options)
                made.add_init_script(AWAKE)
                return made
            return created
        browser.new_context, browser.new_page = awake(browser.new_context), awake(browser.new_page)
    return browser
