declare module 'jsmediatags/dist/jsmediatags.min.js' {
  type ParsedTags = {
    title?: string;
    artist?: string;
    album?: string;
    picture?: unknown;
  };

  const jsmediatags: {
    read: (
      file: File,
      callbacks: {
        onSuccess: (tag: { tags: ParsedTags }) => void;
        onError: () => void;
      }
    ) => void;
  };

  export default jsmediatags;
}
