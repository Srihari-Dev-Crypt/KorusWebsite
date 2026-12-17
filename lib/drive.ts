export function folderId(input:string) {
  try {
    const url=new URL(input.trim())
    if(url.origin!=='https://drive.google.com'||url.username||url.password)return null
    return /^\/drive\/(?:u\/\d+\/)?folders\/([\w-]{10,160})\/?$/.exec(url.pathname)?.[1]??null
  } catch { return null }
}
