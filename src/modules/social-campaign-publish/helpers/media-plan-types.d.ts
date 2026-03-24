export type MediaPlanVersionIdObject = {
  versionString: string;
  mediaPlan: {
    id: string;
    name: string;
    version: string;
    createdAt: string;
    status?: string | null | undefined;
  };
};

export type TransformedVersionGroupsType = {
  majorVersion: number;
  versions:
    | {
        versionString: string;
        mediaPlan: {
          id: string;
          name: string;
          version: string;
          createdAt: string;
          status: string | null | undefined;
        };
      }[]
    | undefined;
};
