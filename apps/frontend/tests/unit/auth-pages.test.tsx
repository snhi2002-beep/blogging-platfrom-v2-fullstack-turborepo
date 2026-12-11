import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router";

vi.mock("react-toastify/unstyled", () => ({
  ToastContainer: () => null,
}));

import { LoginPage } from "../../app/pages/login/LoginPage";
import { RegisterPage } from "../../app/pages/register/RegisterPage";
import { ForgotPasswordPage } from "../../app/pages/forgot-password/ForgotPasswordPage";
import { ResetPasswordPage } from "../../app/pages/reset-password/ResetPasswordPage";
import { ProfilePage } from "../../app/pages/profile/ProfilePage";
import { Welcome } from "../../app/welcome/welcome";

function renderPage(
  page: ReactElement,
  initialEntries: string[] = ["/"],
): string {
  return renderToStaticMarkup(
    createElement(MemoryRouter, { initialEntries }, page),
  );
}

describe("frontend route page rendering", () => {
  it("renders the login form and its navigation links", () => {
    const html = renderPage(createElement(LoginPage), ["/login"]);

    expect(html).toContain("Login to your account");
    expect(html).toContain('name="email"');
    expect(html).toContain('name="password"');
    expect(html).toContain('href="/forgot-password"');
    expect(html).toContain('href="/register"');
  });

  it("renders the registration inputs and initially disabled submit action", () => {
    const html = renderPage(createElement(RegisterPage), ["/register"]);

    expect(html).toContain("Create an account");
    expect(html).toContain('name="username"');
    expect(html).toContain('name="email"');
    expect(html).toContain('name="password"');
    expect(html).toContain('name="confirmPassword"');
    expect(html).toContain("Create account");
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });

  it("renders the forgot-password form before submission", () => {
    const html = renderPage(createElement(ForgotPasswordPage), ["/forgot-password"]);

    expect(html).toContain("Forgot password?");
    expect(html).toContain('type="email"');
    expect(html).toContain("Send reset link");
    expect(html).toContain("Back to sign in");
  });

  it("shows a safe recovery link message when the reset token is missing", () => {
    const html = renderPage(createElement(ResetPasswordPage), ["/reset-password"]);

    expect(html).toContain("Invalid reset link");
    expect(html).toContain("Request a new link");
    expect(html).not.toContain("Set a new password");
  });

  it("renders password requirements when a reset token is present", () => {
    const html = renderPage(
      createElement(ResetPasswordPage),
      ["/reset-password?token=test-reset-token"],
    );

    expect(html).toContain("Set a new password");
    expect(html).toContain("At least 8 characters");
    expect(html).toContain("One uppercase letter");
    expect(html).toContain("One special character");
    expect(html).toContain("Reset password");
  });

  it("renders the current profile placeholder without throwing", () => {
    const html = renderPage(createElement(ProfilePage), ["/profile"]);

    expect(html).toContain("Profile Page");
  });

  it("renders the current home-page welcome view", () => {
    const html = renderPage(createElement(Welcome));

    expect(html).toContain('alt="React Router"');
    expect(html).toContain("What's next?");
    expect(html).toContain("React Router Docs");
  });
});
