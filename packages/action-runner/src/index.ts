export type ActionKind = 'write_file' | 'delete_file' | 'read_file' | 'run_shell' | 'deploy';

export interface Action {
  kind: ActionKind;
}
