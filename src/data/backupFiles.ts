/** Ghi/đọc file sao lưu trên thiết bị (expo-file-system, expo-sharing). Dùng chung cho màn Cài đặt. */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { exportBackupJson } from './backup';
import { LoiDuLieu } from './errors';
import type { Db } from './sql';

/** Xuất JSON ra file trong bộ nhớ đệm rồi mở hộp chia sẻ. Trả về mốc thời gian ISO. */
export async function xuatFileSaoLuu(db: Db): Promise<string> {
  if (!(await Sharing.isAvailableAsync())) throw new LoiDuLieu('Thiết bị không hỗ trợ chia sẻ file');
  const { json, fileName, exportedAt } = await exportBackupJson(db);
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Lưu file sao lưu' });
  return exportedAt;
}

export async function docFileSaoLuu(uri: string): Promise<string> {
  try {
    return await new File(uri).text();
  } catch {
    throw new LoiDuLieu('Không đọc được file đã chọn');
  }
}

