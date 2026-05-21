export interface GenerationOptions {
  template: string;
  data: Record<string, unknown>;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface GenerateRequest {
  id: string;
  type: string;
  sections: string[];
  planVersionId?: string;
  username: string;
}
