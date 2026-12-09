// Study spaces (#222): reading and sending anonymous reports. Only room ids and answers go to the
// server; never a position or a name.
import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import type { StudyRoomId } from "./rooms";
import { studySpacesStrings } from "./strings";
import { isReportResult, parseSpaceReports, type ReportResult, type SpaceLevel, type SpaceReport } from "./study-spaces";

export async function fetchSpaceReports(): Promise<SpaceReport[]> {
  const { data, error } = await supabase.rpc("study_space_reports");
  const reports = error ? null : parseSpaceReports(data);
  if (reports === null) {
    throw new Error(strings(studySpacesStrings).loadError);
  }
  return reports;
}

export async function reportStudySpace(room: StudyRoomId, level: SpaceLevel): Promise<ReportResult> {
  const { data, error } = await supabase.rpc("report_study_space", { room, level });
  if (error || !isReportResult(data)) {
    throw new Error(strings(studySpacesStrings).couldNotReport);
  }
  return data;
}
