/**
 * The cache tag for anything showing this user's todos. A write invalidates it
 * after it settles, so a page returned to loads the list afresh. It moves to
 * `src/shared` once a second module shows todos and has to be dropped too.
 */
export const TODOS_TAG = "todos";
