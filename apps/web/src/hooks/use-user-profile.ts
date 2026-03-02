"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

interface UserProfile {
  id: string;
  email: string | null;
}

export function useUserProfile() {
  const { user } = useAuth();

  return useQuery<UserProfile>({
    queryKey: ["user-profile"],
    queryFn: () => api.getUserProfile(),
    enabled: !!user,
    staleTime: 30_000,
  });
}
