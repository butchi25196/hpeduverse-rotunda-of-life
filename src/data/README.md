# src/data — dữ liệu học tập

| Tệp | Nội dung | Trạng thái |
|---|---|---|
| `rooms.js`, `species.js`, `quiz-banks.js`, `rewards.js` | Trích nguyên văn Prototype V5. **Ứng dụng đang dùng các tệp này.** | Giữ nguyên |
| `exhibits.js` | Liên kết hiện vật ↔ GLB, tỉ lệ trưng bày, `EXTRA_SPECIES` | Đang dùng |
| `rooms/NN.json` (00–11) | Hồ sơ không gian: giới thiệu, ý chính, chú thích tranh/panorama, ý tưởng phim, hồ sơ PaleoDex từng hiện vật, 4 kịch bản thuyết minh `VO-NN-0x`, nguồn | Bản nháp, **chưa nối vào ứng dụng**, chờ duyệt khoa học |
| `quizzes/NN.json` (00–11) | Ngân hàng 16 câu/không gian (6 Nhận biết · 6 Thông hiểu · 4 Vận dụng), mỗi lượt rút 4/4/2, đạt 8/10, mỗi câu có giải thích | Bản nháp, **chưa thay `quiz-banks.js`**, chờ duyệt |

Định dạng: JSON UTF-8, một tệp mỗi không gian, tên theo checklist (`DATA-NN`, `QUIZ-NN`).

## Quy ước nội dung
- Không tự tạo số liệu: con số chỉ ghi khi đã được công bố rộng rãi, luôn kèm “khoảng / ước tính”; điều chưa rõ ghi ở trường `unknown` hoặc để `null`.
- Mỗi hồ sơ hiện vật có `review: true` cho đến khi người duyệt xác nhận.
- `id` hiện vật và `ref` của câu hỏi trùng với `id` trong `species.js` / `EXTRA_SPECIES` để nút “Ôn tập hiện vật” mở đúng hồ sơ.
- Câu hỏi giữ đúng schema của `quiz-banks.js` (`level`, `q`, `o`, `a`, `e`, `ref`); `startQuiz` đã tự xáo đáp án nên vị trí `a` không ảnh hưởng.
- Kịch bản thuyết minh dùng đường dẫn MP3/VTT đề xuất trong checklist (`assets/audio/narration/NN/stop-0x.mp3|.vtt`); chưa có tệp âm thanh.

## Kiểm tra
```
npm run validate-content
```
