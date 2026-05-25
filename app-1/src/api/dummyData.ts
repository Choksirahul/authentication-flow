import { apiRequest } from "./client";
import type { DummyItem } from "../types";

type DummyDataResponse = {
  data: DummyItem[];
};

export function getDummyData(token: string) {
  return apiRequest<DummyDataResponse>("/api/dummy-data", {
    token,
  });
}
