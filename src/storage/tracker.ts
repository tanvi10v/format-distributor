import type { DistributionResult } from "../generator/types.js";

const jobs = new Map<string, DistributionResult>();

export function saveJob(result: DistributionResult): void {
  jobs.set(result.jobId, result);
}

export function getJob(jobId: string): DistributionResult | undefined {
  return jobs.get(jobId);
}

export function listJobs(): DistributionResult[] {
  return Array.from(jobs.values()).sort(
    (a, b) => b.generatedAt.getTime() - a.generatedAt.getTime()
  );
}

export function cleanupOldJobs(maxAgeHours = 24): void {
  const cutoff = Date.now() - maxAgeHours * 60 * 60 * 1000;
  for (const [id, job] of jobs) {
    if (job.generatedAt.getTime() < cutoff) {
      jobs.delete(id);
    }
  }
}
