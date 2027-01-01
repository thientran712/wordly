"use client";

// Logic đặt mật khẩu mới từ link email cũ (dùng chung v1/v2).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { newPasswordError } from "@/lib/auth/password-reset";

export default function useResetPassword() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const pwErr = newPasswordError(password, confirm);
    if (pwErr) {
      setError(pwErr);
      return;
    }
    setIsLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(error.message);
    } else {
      setDone(true);
      setTimeout(() => router.push("/"), 2000);
    }
    setIsLoading(false);
  };

  return { password, setPassword, confirm, setConfirm, showPassword, setShowPassword, isLoading, done, error, handleSubmit };
}
