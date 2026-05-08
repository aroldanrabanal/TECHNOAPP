"use client";

import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/hooks/use-auth";
import { clearPendingSoftLoginIntent, getPendingSoftLoginIntent } from "@/hooks/use-soft-login-gate";
import {
  getEventAttendanceStatus,
  isInterestedInEvent,
  setEventAttendanceStatus,
  setInterestedInEvent,
} from "@/lib/local-storage/demo-profile";
import { isDemoMocksEnabled } from "@/lib/runtime-flags";
import type { AttendeeStatus } from "@/lib/types";

interface AttendeeResponse {
  ok: boolean;
  message?: string;
  attendee?: {
    status: AttendeeStatus | null;
    interested: boolean;
    going: boolean;
    interestedCount: number;
    goingCount: number;
    raInterestedCount: number;
    totalInterestedCount: number;
  };
}

interface UseEventInterestOptions {
  eventId: string;
  initialInterestedCount: number;
  initialRaInterestedCount?: number;
  initialGoingCount?: number;
  useMockSource?: boolean;
}

export function useEventInterest({
  eventId,
  initialInterestedCount,
  initialRaInterestedCount = 0,
  initialGoingCount = 0,
  useMockSource = false,
}: UseEventInterestOptions) {
  const { user, loading } = useAuth();
  const [status, setStatus] = useState<AttendeeStatus | null>(null);
  const [interested, setInterested] = useState(false);
  const [going, setGoing] = useState(false);
  const [interestedCount, setInterestedCount] = useState(initialInterestedCount);
  const [goingCount, setGoingCount] = useState(initialGoingCount);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const isUsingMocks = useMockSource || isDemoMocksEnabled;

  useEffect(() => {
    if (!user) return;

    const currentUser = user;
    let ignore = false;

    async function loadInterest() {
      if (isUsingMocks) {
        const localStatus = getEventAttendanceStatus(eventId);
        const localInterested = localStatus === "interested" || isInterestedInEvent(eventId);
        const localGoing = localStatus === "going";
        if (ignore) return;
        setStatus(localGoing ? "going" : localInterested ? "interested" : null);
        setInterested(localInterested);
        setGoing(localGoing);
        setInterestedCount(
          Math.max(0, initialInterestedCount + (localInterested ? 1 : 0))
        );
        setGoingCount(Math.max(0, initialGoingCount + (localGoing ? 1 : 0)));
        return;
      }

      try {
        setError(null);
        const token = await currentUser.getIdToken();
        const searchParams = new URLSearchParams({
          eventId,
          interestedCount: String(initialInterestedCount),
          goingCount: String(initialGoingCount),
          raInterestedCount: String(initialRaInterestedCount),
        });
        const response = await fetch(`/api/attendees?${searchParams}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await response.json()) as AttendeeResponse;

        if (ignore) return;

        if (!response.ok || !data.attendee) {
          throw new Error(data.message ?? "No se pudo cargar tu interés.");
        }

        setStatus(data.attendee.status ?? null);
        setInterested(data.attendee.interested);
        setGoing(data.attendee.going);
        setInterestedCount(data.attendee.totalInterestedCount);
        setGoingCount(data.attendee.goingCount ?? 0);
      } catch {
        if (!ignore) setError("No se pudo cargar tu interés.");
      }
    }

    void loadInterest();
    return () => {
      ignore = true;
    };
  }, [eventId, initialGoingCount, initialInterestedCount, initialRaInterestedCount, isUsingMocks, user]);

  const setAttendance = useCallback(
    async (nextStatus: AttendeeStatus | null) => {
      if (!user) return;
      const currentUser = user;
      setError(null);
      setIsSaving(true);

      try {
        if (isUsingMocks) {
          setEventAttendanceStatus(eventId, nextStatus);
          setInterestedInEvent(eventId, nextStatus === "interested");
          setStatus(nextStatus);
          setInterested(nextStatus === "interested");
          setGoing(nextStatus === "going");
          setInterestedCount(
            Math.max(0, initialInterestedCount + (nextStatus === "interested" ? 1 : 0))
          );
          setGoingCount(Math.max(0, initialGoingCount + (nextStatus === "going" ? 1 : 0)));
          return;
        }

        const token = await currentUser.getIdToken();
        const response = await fetch("/api/attendees", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            eventId,
            status: nextStatus,
          }),
        });
        const data = (await response.json()) as AttendeeResponse;

        if (!response.ok || !data.attendee) {
          throw new Error(data.message ?? "No se pudo guardar tu interés.");
        }

        setStatus(data.attendee.status ?? null);
        setInterested(data.attendee.interested);
        setGoing(data.attendee.going);
        setInterestedCount(data.attendee.totalInterestedCount);
        setGoingCount(data.attendee.goingCount ?? 0);
      } catch {
        setError("No se pudo guardar tu interés. Intenta de nuevo.");
      } finally {
        setIsSaving(false);
      }
    },
    [eventId, initialInterestedCount, initialGoingCount, isUsingMocks, user]
  );

  const setInterest = useCallback(
    async (nextInterested: boolean) => {
      await setAttendance(nextInterested ? "interested" : null);
    },
    [setAttendance]
  );

  const setGoingStatus = useCallback(
    async (nextGoing: boolean) => {
      await setAttendance(nextGoing ? "going" : null);
    },
    [setAttendance]
  );

  useEffect(() => {
    if (loading || !user) return;
    const pendingIntent = getPendingSoftLoginIntent();
    if (!pendingIntent || pendingIntent.key !== "event-interest") return;
    if (pendingIntent.payload?.eventId !== eventId) return;

    clearPendingSoftLoginIntent();
    queueMicrotask(() => {
      void setAttendance("interested");
    });
  }, [eventId, loading, setAttendance, user]);

  return {
    user,
    loading,
    status,
    interested,
    going,
    interestedCount,
    goingCount,
    error,
    isSaving,
    setAttendance,
    setGoingStatus,
    setInterest,
  };
}
