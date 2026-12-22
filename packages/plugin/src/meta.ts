// Blockbench tracks uv_mode but does not track project names itself.
function captureMeta({ aspects, save }: any) {
  if (aspects?.luzzi_meta) save.luzzi_meta = { name: Project.name, geometry_name: Project.geometry_name };
}
function restoreMeta({ save }: any) {
  if (save?.luzzi_meta) {
    Project.name = save.luzzi_meta.name;
    Project.geometry_name = save.luzzi_meta.geometry_name;
  }
}

export function registerMetaUndo() {
  Blockbench.on("create_undo_save", captureMeta);
  Blockbench.on("load_undo_save", restoreMeta);
}
export function unregisterMetaUndo() {
  Blockbench.removeListener("create_undo_save", captureMeta);
  Blockbench.removeListener("load_undo_save", restoreMeta);
}
