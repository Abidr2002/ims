import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { authService } from "../services/authService";

const TestConsumer: React.FC = () => {
  const { user, loading, login, logout } = useAuth();
  if (loading) return <div>Loading Auth...</div>;
  return (
    <div>
      <div data-testid="user-email">{user ? user.email : "No User"}</div>
      <button onClick={() => login("test@ims.local", "secret")}>Login Action</button>
      <button onClick={() => logout()}>Logout Action</button>
    </div>
  );
};

describe("AuthContext Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws error when useAuth is called outside AuthProvider", () => {
    // Suppress console.error for expected React boundary error
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TestConsumer />)).toThrow(
      "useAuth must be used within an AuthProvider"
    );
    spy.mockRestore();
  });

  it("initializes with user if refresh and me succeed", async () => {
    vi.spyOn(authService, "refresh").mockResolvedValueOnce("token-abc");
    vi.spyOn(authService, "me").mockResolvedValueOnce({
      id: "1",
      name: "Super Admin",
      email: "admin@ims.local",
      role: "ADMIN"
    });

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    expect(screen.getByText("Loading Auth...")).toBeInTheDocument();
    await act(async () => {});
    expect(screen.getByTestId("user-email")).toHaveTextContent("admin@ims.local");
  });

  it("handles login and logout in AuthProvider", async () => {
    vi.spyOn(authService, "refresh").mockRejectedValueOnce(new Error("No session"));

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>
    );

    await act(async () => {});
    expect(screen.getByTestId("user-email")).toHaveTextContent("No User");

    // Login action
    vi.spyOn(authService, "login").mockResolvedValueOnce({
      token: "tok-1",
      user: { id: "2", name: "Staff", email: "staff@ims.local", role: "STAFF" }
    });

    await act(async () => {
      screen.getByText("Login Action").click();
    });
    expect(screen.getByTestId("user-email")).toHaveTextContent("staff@ims.local");

    // Logout action
    vi.spyOn(authService, "logout").mockResolvedValueOnce(undefined);
    await act(async () => {
      screen.getByText("Logout Action").click();
    });
    expect(screen.getByTestId("user-email")).toHaveTextContent("No User");
  });
});

