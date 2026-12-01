import type { Collector } from "../core/types.js";
import { exampleCollector } from "./example-noop.js";
import { airbnbDiscovery } from "./airbnb-discovery.js";
import { airbnbListing } from "./airbnb-listing.js";
import { osmBoundaries } from "./osm-boundaries.js";
import { zaloMock } from "./zalo-mock.js";
import { airdnaResearch } from "./airdna-research.js";
import { s08DanhMuc } from "./s08-danh-muc.js";
import { s07DanhMuc } from "./s07-danh-muc.js";
import { s16ThuocTinh } from "./s16-thuoc-tinh.js";
import { s10BangHang } from "./s10-bang-hang.js";
import { s09QuyCan } from "./s09-quy-can.js";

/** Registry plugin — thêm nguồn mới: tạo file + import ở đây, không sửa core. */
export const COLLECTORS: Map<string, Collector> = new Map([
  [exampleCollector.id, exampleCollector],
  [airbnbDiscovery.id, airbnbDiscovery],
  [airbnbListing.id, airbnbListing],
  [osmBoundaries.id, osmBoundaries],
  [zaloMock.id, zaloMock],
  [airdnaResearch.id, airdnaResearch],
  [s08DanhMuc.id, s08DanhMuc],
  [s07DanhMuc.id, s07DanhMuc],
  [s16ThuocTinh.id, s16ThuocTinh],
  [s10BangHang.id, s10BangHang],
  [s09QuyCan.id, s09QuyCan],
]);
