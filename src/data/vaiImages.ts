/** Lưu ảnh vải cố định vào thư mục tài liệu của ứng dụng (không bị hệ điều hành xoá cache). */
import { Directory, File, Paths } from 'expo-file-system';

const THU_MUC_ANH = 'vai-images';

function layDuoiFile(uri: string): string {
  const clean = uri.split('?')[0] ?? '';
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(clean);
  return match ? match[1].toLowerCase() : 'jpg';
}

/**
 * Copy file ảnh từ cache/thư viện vào `${documentDirectory}vai-images/` và trả về URI cố định.
 */
export async function luuAnhVaiCoDinh(sourceUri: string): Promise<string> {
  const dir = new Directory(Paths.document, THU_MUC_ANH);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  const ext = layDuoiFile(sourceUri);
  const tenFile = `vai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const src = new File(sourceUri);
  const dst = new File(dir, tenFile);
  src.copy(dst);
  return dst.uri;
}

