"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/shared/components/ui/button";

export interface LogoutButtonProps {
  className?: string;
}

/**
 * Кнопка выхода из аккаунта
 *
 * @param {string} [className] - Дополнительные CSS классы
 */
export function LogoutButton({ className }: LogoutButtonProps) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleLogout}
      className={className}
    >
      <LogOut className="size-4 mr-2" />
      Выйти
    </Button>
  );
}
