import type { DungeonZoneId } from '../types';

export type CefrLevel = 'A1' | 'A2' | 'B1';

export interface CaveMapDef {
  map: number; // 1..60
  nameVi: string;
  topicVi: string;
  depthM: number;
  cefr: CefrLevel;
  tier: DungeonZoneId; // 1 = A1 (0-300m), 2 = A2 (300-1200m), 3 = B1 (1200-3000m)
  isBossMap: boolean;
  bossTitleVi?: string;
  isBaseCampAfter: boolean;
}

const RAW_MAPS: [string, string, string?][] = [
  // TẦNG 1: A1 (Map 01 - 15 | 0m - 300m)
  ['Giếng Trời Khởi Đầu', 'Chào hỏi, đại từ, động từ cơ bản'],
  ['Hốc Đá Đồng Hồ Nắng', 'Số đếm, ngày tháng, giờ giấc'],
  ['Mái Vòm Tổ Tiên', 'Gia đình, người thân, ngoại hình'],
  ['Lán Trại Trong Hang', 'Phòng ốc, nội thất, đồ vật quen thuộc'],
  ['Rương Vải Thám Hiểm', 'Màu sắc, quần áo, phụ kiện', 'Kẻ Gác Rương Bụi Phủ'],
  ['Hang Nấm Phát Sáng', 'Rau củ, trái cây, thịt cá, đồ uống'],
  ['Bếp Lửa Ngầm', 'Món ăn, gọi món, tính từ vị giác'],
  ['Khe Núi Tiếng Vọng', 'Động vật nuôi, vật dụng hàng ngày'],
  ['Ngã Ba Mê Cung Đá', 'Phương hướng, giới từ, địa điểm công cộng'],
  ['Đường Ray Xe Goòng Cổ', 'Phương tiện đi lại, động từ di chuyển', 'Đầu Máy Rỉ Sét'],
  ['Nhật Ký Thợ Mỏ', 'Hoạt động sinh hoạt từ sáng tới tối'],
  ['Hồ Gió Lồng', 'Thời tiết, các mùa, thiên nhiên đơn giản'],
  ['Suối Khoáng Trị Liệu', 'Bộ phận cơ thể, triệu chứng đau ốm'],
  ['Lớp Học Dưới Vòm Đá', 'Trường học, môn học, đồ dùng học tập'],
  ['Cổng Thạch Nhũ Đỏ', 'Sở thích, cảm xúc cơ bản, trái nghĩa', 'Thạch Quái Cửa Hang (Boss A1)'],

  // TẦNG 2: A2 (Map 16 - 35 | 300m - 1.200m)
  ['Phiên Chợ Đèn Lồng', 'Mua sắm, đóng gói, số lượng, giá cả'],
  ['Hầm Đúc Tiền Cổ', 'Tiền tệ, thanh toán, đổi tiền, hóa đơn'],
  ['Trạm Ống Khí Gửi Thư', 'Gửi thư, bưu kiện, liên lạc'],
  ['Lò Nướng Đá Nóng', 'Nấu nướng, chế biến, dụng cụ bếp'],
  ['Xưởng Dệt Tơ Bạc', 'Kích cỡ, chất liệu, thử đồ, phong cách', 'Bậc Thầy Khung Cửi'],
  ['Nhà Ga Địa Đạo', 'Đặt vé, lịch trình, trễ chuyến, chỉ dẫn'],
  ['Bến Khí Cầu Hố Sụt', 'Thủ tục bay, hành lý, hải quan'],
  ['Lữ Quán Vách Đá', 'Đặt phòng, tiện nghi, dịch vụ'],
  ['Hầm Hóa Thạch Cổ', 'Tham quan, lịch sử cơ bản, trưng bày'],
  ['Bến Đò Sông Bích Ngọc', 'Chuyến đi, trải nghiệm, kỳ nghỉ', 'Người Lái Đò Mù Sương'],
  ['Ký Túc Xá Học Giả', 'Cuộc sống học đường, ôn tập, thi cử'],
  ['Đại Công Trường Đá', 'Nghề nghiệp mở rộng, nơi làm việc'],
  ['Hầm Dược Thảo Bóng Tối', 'Bệnh thông thường, thuốc men, lời khuyên'],
  ['Tàng Kinh Các Dưới Đá', 'Thể loại sách, đọc hiểu, báo chí'],
  ['Quảng Trường Đom Đóm', 'Tiệc tùng, lời mời, hẹn gặp', 'Kẻ Trông Cổng Lễ Hội'],
  ['Đấu Trường Cát Ngầm', 'Thể thao, dụng cụ, luật chơi cơ bản'],
  ['Hốc Đá Âm Vang', 'Giải trí, phim ảnh, âm nhạc, nghệ thuật'],
  ['Rừng Đá Nguyên Sinh', 'Địa hình, động thực vật hoang dã'],
  ['Trạm Điện Từ Cổ Đại', 'Điện thoại, Internet, thiết bị cơ bản'],
  ['Cầu Xương Hóa Thạch', 'Tính cách, giao tiếp đời thường', 'Cự Nhân Đá Ngầm (Boss A2)'],

  // TẦNG 3: B1 (Map 36 - 60 | 1.200m - 3.000m)
  ['Hồ Gương Phản Chiếu', 'Sắc thái cảm xúc sâu B1'],
  ['Hành Lang Tượng Đá', 'Phẩm chất, thái độ, ưu nhược điểm'],
  ['Cầu Treo Lòng Vực', 'Quan hệ, mâu thuẫn, hòa giải, hỗ trợ'],
  ['Khu Dân Cư Đa Bộ Tộc', 'Phong tục, truyền thống, văn hóa'],
  ['Hang Ký Ức Trầm Tích', 'Kể chuyện, kỷ niệm, liên từ mạch lạc', 'Bóng Ma Tiếng Vọng'],
  ['Cổng Sắt Hội Khảo Cổ', 'Phỏng vấn, hồ sơ, kỹ năng, bằng cấp'],
  ['Phòng Bản Đồ Đá Quý', 'Dự án, mục tiêu, hợp tác, collocations'],
  ['Hội Chợ Khoáng Sản', 'Quảng cáo, bán lẻ, quyền lợi, khiếu nại'],
  ['Hầm Vàng Núi Lửa', 'Tiết kiệm, chi tiêu, ngân sách, tài chính'],
  ['Đại Sảnh Thương Nghị', 'Đàm phán, thỏa thuận, thành công/thất bại', 'Thủ Kho Pha Lê'],
  ['Hầm Máy Tương Lai', 'Công nghệ số, phần mềm, AI cơ bản'],
  ['Đài Phát Sóng Dưới Đáy', 'Mạng xã hội, quyền riêng tư, bảo mật'],
  ['Phòng Khắc Bia Thời Sự', 'Báo chí, tin tức thời sự, phỏng vấn'],
  ['Khán Phòng Ánh Đá', 'Đánh giá phim/sách/nhạc (review B1)'],
  ['Lõi Lưu Trữ Trung Tâm', 'Thiết bị hiện đại, lỗi kỹ thuật, hướng dẫn', 'Cỗ Máy Gác Đền'],
  ['Rừng Rêu Lọc Khí', 'Ô nhiễm, tái chế, bảo vệ thiên nhiên'],
  ['Lò Địa Nhiệt Lòng Đất', 'Biến đổi khí hậu, năng lượng sạch'],
  ['Vườn Đá Dưỡng Sinh', 'Lối sống lành mạnh, dinh dưỡng, giấc ngủ'],
  ['Mạng Lưới Tàu Xuyên Núi', 'Giao thông, hạ tầng đô thị, quy định'],
  ['Ngục Tối Công Lý', 'An ninh, luật lệ, trách nhiệm công dân', 'Quan Án Đá Đen'],
  ['Đấu Trường Biện Luận Ngầm', 'Nêu quan điểm, đồng tình/phản đối, thuyết phục'],
  ['Thư Viện Băng Tuyết', 'Mục tiêu, động lực, tự phát triển'],
  ['Đài Quan Sát Địa Chấn', 'So sánh, số liệu, xu hướng'],
  ['Mê Cung Bia Cổ', 'Cụm động từ (phrasal verbs) & thành ngữ B1'],
  ['Lõi Pha Lê Cổ Ngữ', 'Liên từ logic & tổng hợp xã hội B1', 'Cổ Long Lòng Đất (Final Boss B1)'],
];

export const CAVE_MAPS: CaveMapDef[] = RAW_MAPS.map(([nameVi, topicVi, bossTitleVi], idx) => {
  const map = idx + 1;
  let cefr: CefrLevel = 'A1';
  let tier: DungeonZoneId = 1;
  let depthM = 0;

  if (map <= 15) {
    cefr = 'A1';
    tier = 1;
    depthM = Math.round((map / 15) * 300);
  } else if (map <= 35) {
    cefr = 'A2';
    tier = 2;
    depthM = 300 + Math.round(((map - 15) / 20) * 900);
  } else {
    cefr = 'B1';
    tier = 3;
    depthM = 1200 + Math.round(((map - 35) / 25) * 1800);
  }

  return {
    map,
    nameVi,
    topicVi,
    depthM,
    cefr,
    tier,
    isBossMap: map % 5 === 0,
    bossTitleVi,
    isBaseCampAfter: map % 5 === 0,
  };
});

export function getCaveMap(floor: number): CaveMapDef {
  if (floor <= CAVE_MAPS.length) {
    return CAVE_MAPS[Math.max(0, floor - 1)];
  }
  const extraDepth = 3000 + (floor - 60) * 100;
  return {
    map: floor,
    nameVi: `Vực Sâu Vô Tận #${floor - 60}`,
    topicVi: 'Đào sâu vô tận • Ôn tập tổng hợp SRS (A1–B1)',
    depthM: extraDepth,
    cefr: 'B1',
    tier: 3,
    isBossMap: floor % 5 === 0,
    bossTitleVi: floor % 5 === 0 ? 'Vệ Thần Lõi Địa Cầu' : undefined,
    isBaseCampAfter: floor % 5 === 0,
  };
}
