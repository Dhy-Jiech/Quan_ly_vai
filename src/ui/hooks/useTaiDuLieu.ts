import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getDb } from '../../data/db';
import { thongBaoLoi } from '../../data/errors';
import type { Db } from '../../data/sql';

/** Tải dữ liệu mỗi lần màn hình được focus; `taiLai()` để làm mới sau khi sửa. */
export function useTaiDuLieu<T>(tai: (db: Db) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loi, setLoi] = useState<string | null>(null);

  const taiLai = useCallback(async () => {
    try {
      setData(await tai(await getDb()));
      setLoi(null);
    } catch (e) {
      setLoi(thongBaoLoi(e));
    }
  }, [tai]);

  useFocusEffect(
    useCallback(() => {
      void taiLai();
    }, [taiLai]),
  );

  return { data, loi, taiLai };
}

