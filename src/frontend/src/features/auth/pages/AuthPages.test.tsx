import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { HttpResponse, delay, http } from "msw";
import ProtectedRoute from "../ProtectedRoute";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import API_BASE_URL from "../../../services/api";
import { useAuth } from "../hooks/useAuth";
import { createTestUser } from "../../../test/factories";
import { server } from "../../../test/mocks/server";
import { renderWithProviders } from "../../../test/test-utils";
import VerifyEmailPage from "./VerifyEmailPage";

describe("login page", () => {
    it("renders required credentials and prevents submitting an empty form", async () => {
        let requestCount = 0;
        server.use(
            http.post(`${API_BASE_URL}/auth/login`, () => {
                requestCount += 1;
                return HttpResponse.json(createTestUser());
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<AuthPagesRoutes />, { route: "/login" });

        expect(await screen.findByRole("heading", { name: "Welcome back" }))
            .toBeInTheDocument();
        const email = screen.getByLabelText("Email address");
        const password = screen.getByLabelText("Password");
        expect(email).toBeRequired();
        expect(password).toBeRequired();

        await user.click(screen.getByRole("button", { name: "Sign in" }));

        expect(email).toBeInvalid();
        expect(requestCount).toBe(0);
    });

    it("rejects an invalid email before making an authentication request", async () => {
        let requestCount = 0;
        server.use(
            http.post(`${API_BASE_URL}/auth/login`, () => {
                requestCount += 1;
                return HttpResponse.json(createTestUser());
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<AuthPagesRoutes />, { route: "/login" });

        const email = await screen.findByLabelText("Email address");
        await user.type(email, "not-an-email");
        await user.type(screen.getByLabelText("Password"), "password123");

        expect(email).toBeInvalid();
        await user.click(screen.getByRole("button", { name: "Sign in" }));
        expect(requestCount).toBe(0);
    });

    it("submits valid credentials, shows loading, authenticates, and returns to the requested route", async () => {
        let submittedCredentials: { email: string; password: string } | undefined;
        server.use(
            http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
                submittedCredentials = await request.json() as {
                    email: string;
                    password: string;
                };
                await delay(80);
                return HttpResponse.json(createTestUser({
                    name: "Signed In Guest",
                }));
            })
        );
        const user = userEvent.setup();

        renderWithProviders(<AuthPagesRoutes />, { route: "/dashboard" });

        await user.type(
            await screen.findByLabelText("Email address"),
            "guest@example.com"
        );
        await user.type(screen.getByLabelText("Password"), "password123");
        await user.click(screen.getByRole("button", { name: "Sign in" }));

        expect(screen.getByRole("button", { name: "Signing in..." }))
            .toBeDisabled();
        expect(await screen.findByRole("heading", {
            name: "Welcome, Signed In Guest",
        })).toBeInTheDocument();
        expect(submittedCredentials).toEqual({
            email: "guest@example.com",
            password: "password123",
        });
    });

    it("displays login API errors and returns the submit button to idle", async () => {
        server.use(
            http.post(`${API_BASE_URL}/auth/login`, () =>
                HttpResponse.json(
                    { message: "Invalid email or password." },
                    { status: 401 }
                )
            )
        );
        const user = userEvent.setup();

        renderWithProviders(<AuthPagesRoutes />, { route: "/login" });

        await user.type(
            await screen.findByLabelText("Email address"),
            "guest@example.com"
        );
        await user.type(screen.getByLabelText("Password"), "wrong-password");
        await user.click(screen.getByRole("button", { name: "Sign in" }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Invalid email or password.");
        expect(screen.getByRole("button", { name: "Sign in" }))
            .toBeEnabled();
    });
});

describe("registration page", () => {
    it("renders required fields and validates email and password lengths", async () => {
        const user = userEvent.setup();
        renderWithProviders(<AuthPagesRoutes />, { route: "/register" });

        expect(await screen.findByRole("heading", { name: "Create an account" }))
            .toBeInTheDocument();
        const fullName = screen.getByLabelText("Full name");
        const email = screen.getByLabelText("Email address");
        const password = screen.getByLabelText("Password");
        const confirmPassword = screen.getByLabelText("Confirm password");

        expect(fullName).toBeRequired();
        expect(email).toBeRequired();
        expect(password).toBeRequired();
        expect(confirmPassword).toBeRequired();

        await user.type(email, "invalid-email");
        await user.type(password, "short");

        expect(email).toBeInvalid();
        expect(password).toHaveAttribute("minLength", "8");
    });

    it("validates password confirmation before registering", async () => {
        let requestCount = 0;
        server.use(
            http.post(`${API_BASE_URL}/auth/register`, () => {
                requestCount += 1;
                return HttpResponse.json(createTestUser());
            })
        );
        const user = userEvent.setup();
        renderWithProviders(<AuthPagesRoutes />, { route: "/register" });

        await user.type(
            await screen.findByLabelText("Full name"),
            "Guest User"
        );
        await user.type(screen.getByLabelText("Email address"), "guest@example.com");
        await user.type(screen.getByLabelText("Password"), "password123");
        await user.type(screen.getByLabelText("Confirm password"), "different123");
        await user.click(screen.getByRole("button", { name: "Create account" }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Passwords do not match.");
        expect(requestCount).toBe(0);
    });

    it("registers successfully and makes the returned user available to the app", async () => {
        let submittedRegistration: {
            fullName: string;
            email: string;
            password: string;
        } | undefined;
        server.use(
            http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
                submittedRegistration = await request.json() as {
                    fullName: string;
                    email: string;
                    password: string;
                };
                return HttpResponse.json(createTestUser({
                    name: "New Guest",
                    email: "new@example.com",
                }));
            })
        );
        const user = userEvent.setup();
        renderWithProviders(<AuthPagesRoutes />, { route: "/register" });

        await user.type(
            await screen.findByLabelText("Full name"),
            "New Guest"
        );
        await user.type(screen.getByLabelText("Email address"), "new@example.com");
        await user.type(screen.getByLabelText("Password"), "password123");
        await user.type(screen.getByLabelText("Confirm password"), "password123");
        await user.click(screen.getByRole("button", { name: "Create account" }));

        expect(await screen.findByRole("heading", { name: "Verify your email" }))
            .toBeInTheDocument();
        expect(submittedRegistration).toEqual({
            fullName: "New Guest",
            email: "new@example.com",
            password: "password123",
        });
    });

    it("displays registration API errors", async () => {
        server.use(
            http.post(`${API_BASE_URL}/auth/register`, () =>
                HttpResponse.json(
                    { message: "Email is already registered." },
                    { status: 409 }
                )
            )
        );
        const user = userEvent.setup();
        renderWithProviders(<AuthPagesRoutes />, { route: "/register" });

        await user.type(
            await screen.findByLabelText("Full name"),
            "Guest User"
        );
        await user.type(screen.getByLabelText("Email address"), "guest@example.com");
        await user.type(screen.getByLabelText("Password"), "password123");
        await user.type(screen.getByLabelText("Confirm password"), "password123");
        await user.click(screen.getByRole("button", { name: "Create account" }));

        expect(await screen.findByRole("alert"))
            .toHaveTextContent("Email is already registered.");
    });
});

function AuthPagesRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/" element={<AuthenticatedHome />} />
            <Route element={<ProtectedRoute allowedRoles={["Customer"]} />}>
                <Route path="/dashboard" element={<AuthenticatedHome />} />
            </Route>
        </Routes>
    );
}

function AuthenticatedHome() {
    const { user } = useAuth();

    return (
        <h1>{user ? `Welcome, ${user.name}` : "Public home"}</h1>
    );
}
