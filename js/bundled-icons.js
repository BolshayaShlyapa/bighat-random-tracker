let catalog;
export function bundledIcons() {
  catalog ??= fetch(new URL('../assets/randomizer/icon-index.json',import.meta.url)).then(async response=>{
    if (!response.ok) throw new Error('Встроенный индекс иконок недоступен');
    return response.json();
  }).catch(error=>{catalog=null;throw error;});
  return catalog;
}

export async function iconBlob(id) {
  const entry=(await bundledIcons())[id];
  if (!entry) return null;
  const response=await fetch(new URL('../Icons_ds2/'+entry.path,import.meta.url));
  return response.ok ? response.blob() : null;
}
