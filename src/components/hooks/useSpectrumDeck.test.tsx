import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useSpectrumDeck } from "./useSpectrumDeck";
import { sampleSpectrumDeck } from "../../state/SampleSpectrumDeck";

afterEach(() => {
  vi.restoreAllMocks();
});

test("retries a failed deck load", async () => {
  const fetchMock = vi.spyOn(globalThis, "fetch");
  fetchMock.mockRejectedValueOnce(new Error("offline"));
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(sampleSpectrumDeck), { status: 200 })
  );

  const { result } = renderHook(() => useSpectrumDeck("en", 1));
  await waitFor(() => expect(result.current.error).toBe("offline"));
  expect(result.current.deck).toBeUndefined();

  act(() => {
    result.current.retry();
  });
  await waitFor(() => expect(result.current.deck).toEqual(sampleSpectrumDeck));
  expect(result.current.error).toBeUndefined();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
