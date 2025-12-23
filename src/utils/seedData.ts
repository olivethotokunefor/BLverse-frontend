// No-op seeder to avoid build-time dependency on supabase client
export const seedSampleData = async () => {
  return { ok: true } as const;
};
