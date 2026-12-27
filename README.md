# Hạt mang điện trong điện trường (AR)

Thí nghiệm thực tế ảo tăng cường cho Vật lí 11: chuyển động của hạt mang điện trong điện trường đều giữa hai bản phẳng song song. Chạy trên trình duyệt, không cần cài đặt.

**Mở thí nghiệm:** https://vnvunguyen.github.io/hat-trong-dien-truong-ar/

| Chế độ | Thiết bị |
|---|---|
| Xem 3D | Mọi máy |
| AR thẻ marker | iPhone, Android, laptop có camera |
| AR mặt bàn | Android có ARCore, trình duyệt Chrome |

Thẻ marker: mở [the-marker.html](https://vnvunguyen.github.io/hat-trong-dien-truong-ar/the-marker.html), in ở tỉ lệ 100% hoặc hiện trên màn hình khác. Thẻ của bài Cân xoắn Coulomb cũng dùng được. Hình ảnh camera được xử lí ngay trên máy, không gửi đi đâu.

## Làm được gì

- Phóng electron, proton, hạt alpha, hạt bụi có trọng lực hoặc hạt X chưa biết.
- Cho v₀ vuông góc, xiên góc hoặc song song với đường sức. Đổi U, d, L, v₀.
- Xem vectơ v, F, thành phần vận tốc, đường sức và vị trí hạt sau những khoảng thời gian bằng nhau. Tạm dừng, tua lại, so sánh vết nhiều lần phóng.
- Đọc độ lệch Y trên màn, ghi số liệu, vẽ đồ thị y(x), y theo x², Y theo U, Y theo 1/v₀² và tìm q/m. Tải tệp CSV.
- Thử thách: tính U để bắn trúng đích.

## Gợi ý tiết dạy

1. Học sinh dự đoán chiều lệch của electron và proton rồi phóng để kiểm tra.
2. Dùng các chấm thời gian và đồ thị y theo x² để rút ra quỹ đạo parabol.
3. Đo Y với các giá trị U và v₀ khác nhau, tìm q/m của electron.
4. Chuyển sang Song song để kiểm tra ½mv² − ½mv₀² = qU.
5. Giao hạt X, hạt bụi hoặc thử thách bắn đích cho nhóm làm nhanh.

Phiếu in: [phieu-hoc-tap.html](https://vnvunguyen.github.io/hat-trong-dien-truong-ar/phieu-hoc-tap.html).

## Giới hạn của mô hình

Điện trường được coi là đều giữa hai bản và bằng 0 ở ngoài. Hạt chuyển động trong chân không, không xét hiệu ứng tương đối tính. Kích thước hạt và độ dài vectơ chỉ minh hoạ; chuyển động được chiếu chậm lại, số lần làm chậm ghi trên màn hình.

## Chạy và kiểm thử trên máy

```
node kiem-thu/may-chu.js     # mở http://localhost:8093
node kiem-thu/kiem-thu.js    # kiểm thử vật lí và nhận dạng thẻ
```

Dùng [three.js](https://threejs.org) r160, giấy phép MIT (`lib/LICENSE-three.txt`).
