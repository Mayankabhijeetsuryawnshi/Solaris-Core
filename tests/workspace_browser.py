"""Run with Playwright for Python against a running Solaris web build."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get("SOLARIS_TEST_URL", "http://127.0.0.1:3000")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
    page = browser.new_page(accept_downloads=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base, wait_until="domcontentloaded")
    galaxy = page.get_by_role("button", name="Galaxy", exact=True)
    pro = page.get_by_role("button", name="Professional", exact=True)
    expect(galaxy).to_have_attribute("aria-pressed", "true")
    expect(page.locator("canvas").first).to_be_attached()
    pro.click()
    expect(page.locator("canvas")).to_have_count(0)
    title, body = page.get_by_label("Title", exact=True), page.get_by_label("Document text")
    title.fill("Meeting notes")
    body.fill("Review deadlines on Friday.")
    page.reload(wait_until="domcontentloaded")
    expect(pro).to_have_attribute("aria-pressed", "true")
    expect(body).to_have_value("Review deadlines on Friday.")
    with page.expect_download() as event:
        page.get_by_role("button", name="Export text").click()
    assert event.value.suggested_filename == "Meeting notes.txt"
    assert Path(event.value.path()).read_text(encoding="utf8").endswith("Review deadlines on Friday.")
    page.route("**/api/summarize-document", lambda route: route.fulfill(json={"summary":"Review deadlines."}))
    page.get_by_role("button", name="Run with Gemini").click()
    expect(page.get_by_text("Review deadlines.", exact=True)).to_be_visible()
    page.get_by_label("Writing task").select_option("actions")
    body.fill("Updated notes")
    expect(page.get_by_text("Review deadlines.", exact=True)).to_have_count(0)
    page.unroute("**/api/summarize-document")
    page.route("**/api/summarize-document", lambda route: route.fulfill(status=503))
    page.get_by_role("button", name="Run with Gemini").click()
    expect(page.get_by_role("alert")).to_contain_text("Writing assistant unavailable")
    page.set_viewport_size({"width":375,"height":760})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    galaxy.click()
    expect(page.locator("canvas").first).to_be_attached()
    page.locator("#center_launch_workspace_btn").click()
    expect(page.locator("#center_launch_workspace_btn")).to_have_count(0)
    expect(page.locator("textarea").first).to_be_attached(timeout=15000)
    pro.click()
    expect(body).to_have_value("Updated notes")
    assert not errors, errors
    browser.close()
    print("Verified mode switching, draft restoration, text export, summary success and failure, and mobile layout.")
