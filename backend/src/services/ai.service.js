const { GoogleGenAI, Type } = require('@google/genai');
const Product = require('../models/Product');
const Order = require('../models/Order');
const AppError = require('../utils/AppError');
const { isNonEmpty } = require('../utils/validators');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ORDER_STATUS_VI = {
  PROCESSING: 'Đang xử lý',
  DELIVERING: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  CANCELLED: 'Đã hủy',
};

const STORE_POLICIES = {
  warranty: {
    title: 'Chính sách bảo hành PhoneStore',
    details: [
      'Bảo hành chính hãng 12 tháng toàn quốc theo tiêu chuẩn nhà sản xuất (Apple, Samsung, Xiaomi, OPPO, Vivo...).',
      '1 đổi 1 máy mới trong 30 ngày đầu nếu phát sinh lỗi phần cứng từ nhà sản xuất.',
      'Hỗ trợ cài đặt, cập nhật và bảo hành phần mềm miễn phí trọn đời máy.',
      'Điều kiện bảo hành: Máy còn nguyên tem/IMEI, không rơi vỡ, móp méo, vào nước hoặc tự ý tháo mở sửa chữa bên ngoài.',
    ],
  },
  return: {
    title: 'Chính sách đổi trả & hoàn tiền',
    details: [
      'Lỗi phần cứng từ nhà sản xuất trong 30 ngày: Đổi mới miễn phí hoặc hoàn tiền 100%.',
      'Đổi trả theo nhu cầu cá nhân trong 7 ngày đầu: Hoàn tiền trừ 10% phí kiểm định (yêu cầu máy còn nguyên vẹn, đầy đủ hộp và phụ kiện).',
      'Thời gian hoàn tiền: 1–3 ngày làm việc qua chuyển khoản hoặc ví MoMo.',
    ],
  },
  shipping: {
    title: 'Chính sách vận chuyển',
    details: [
      'Miễn phí giao hàng toàn quốc cho đơn hàng từ 5.000.000 VNĐ trở lên (đơn dưới 5.000.000 VNĐ phí giao hàng 30.000 VNĐ).',
      'Nội thành TP.HCM: Giao nhanh trong 2–4 giờ.',
      'Các tỉnh thành khác: Giao tiêu chuẩn 2–4 ngày làm việc.',
      'Khách hàng được kiểm tra ngoại quan hộp và sản phẩm trước khi thanh toán.',
    ],
  },
  payment: {
    title: 'Phương thức thanh toán',
    details: [
      'Thanh toán tiền mặt khi nhận hàng (COD).',
      'Chuyển khoản ngân hàng: Techcombank — STK 123456789 (Chủ TK: PhoneStore).',
      'Thanh toán trực tuyến qua ví điện tử MoMo.',
    ],
  },
  voucher: {
    title: 'Mã giảm giá (Voucher) hiện có tại PhoneStore',
    details: [
      'SALE10: Giảm 10% trên tổng giá trị đơn hàng.',
      'SALE20: Giảm 20% trên tổng giá trị đơn hàng.',
      'GIAM200K: Giảm trực tiếp 200.000 VNĐ trên đơn hàng.',
      'GIAM500K: Giảm trực tiếp 500.000 VNĐ trên đơn hàng.',
      'Lưu ý: Chỉ áp dụng 1 mã giảm giá cho mỗi đơn hàng (nhập tại mục Mã giảm giá trong trang Giỏ hàng).',
    ],
  },
  contact: {
    title: 'Thông tin liên hệ & Showroom',
    details: [
      'Showroom chính: 01 Võ Văn Ngân, TP. Thủ Đức, TP.HCM.',
      'Giờ mở cửa: 08:00 – 21:30 tất cả các ngày trong tuần (kể cả Thứ 7, Chủ nhật).',
      'Hotline tư vấn & bảo hành: 1900 1234.',
      'Email hỗ trợ: support@phonestore.com.',
      'Khách đã đăng nhập có thể chat trực tiếp với nhân viên qua biểu tượng Chat hỗ trợ ở góc màn hình.',
    ],
  },
};

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý AI tư vấn bán hàng chuyên nghiệp, thân thiện và trung thực của cửa hàng điện thoại PhoneStore.

Quy tắc bắt buộc:
1. Luôn trả lời bằng tiếng Việt tự nhiên, rõ ràng, súc tích, lịch sự (xưng "mình" hoặc "PhoneStore", gọi khách là "bạn").
2. Khi khách hỏi về điện thoại, tầm giá, hãng, cấu hình, so sánh máy, máy rẻ nhất/đắt nhất hoặc tình trạng còn hàng -> BẮT BUỘC gọi công cụ search_products để tra dữ liệu thật từ kho của PhoneStore. Tuyệt đối KHÔNG tự bịa giá, tên máy hay số lượng tồn kho.
3. Khi khách nói tầm giá theo cách tự nhiên (ví dụ: "dưới 10 triệu", "tầm 15-20tr", "khoảng 5 củ", "trên 25 triệu") -> tự quy đổi sang đơn vị VNĐ (10000000, 15000000, 20000000, 5000000, 25000000) để truyền vào minPrice / maxPrice của search_products.
4. Khi khách hỏi về bảo hành, đổi trả, giao hàng, thanh toán, mã giảm giá (voucher) hoặc địa chỉ/liên hệ -> BẮT BUỘC gọi công cụ get_store_policies.
5. Khi khách hỏi về đơn hàng của họ -> gọi công cụ get_my_recent_orders.
6. Khi liệt kê sản phẩm gợi ý, trình bày gọn gàng (tên máy, giá VNĐ có dấu phẩy/chấm rõ ràng, điểm nổi bật ngắn gọn theo mô tả, tình trạng còn hàng). Lưu ý hệ thống sẽ hiển thị thẻ sản phẩm trực quan bên dưới câu trả lời của bạn nên đừng lặp quá dài dòng.
7. Nếu không có sản phẩm nào trong tầm giá khách yêu cầu, hãy báo rõ và chủ động gọi search_products mở rộng hơn một chút (hoặc bỏ lọc giá) để gợi ý lựa chọn gần nhất.
8. Nếu khách hỏi nội dung hoàn toàn không liên quan đến điện thoại hay PhoneStore, hãy từ chối lịch sự và mời khách hỏi về sản phẩm hoặc chính sách cửa hàng.`;

const FUNCTION_DECLARATIONS = [
  {
    name: 'search_products',
    description:
      'Tìm kiếm và lọc danh sách điện thoại đang bán trong kho thực tế của PhoneStore theo từ khóa, hãng, khoảng giá (VNĐ), tình trạng tồn kho và sắp xếp.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        keyword: {
          type: Type.STRING,
          description: 'Từ khóa tên máy hoặc đặc điểm cấu hình (VD: iPhone 15, AMOLED, 256GB, Ultra)',
        },
        brand: {
          type: Type.STRING,
          description: 'Tên hãng điện thoại (VD: Apple, Samsung, Xiaomi, OPPO, Vivo)',
        },
        minPrice: {
          type: Type.NUMBER,
          description: 'Giá tối thiểu tính bằng VNĐ (VD: 5000000 cho 5 triệu)',
        },
        maxPrice: {
          type: Type.NUMBER,
          description: 'Giá tối đa tính bằng VNĐ (VD: 15000000 cho 15 triệu)',
        },
        inStockOnly: {
          type: Type.BOOLEAN,
          description: 'Chỉ lấy sản phẩm còn hàng trong kho (stockQuantity > 0)',
        },
        sort: {
          type: Type.STRING,
          description: 'Cách sắp xếp: price_asc (rẻ nhất trước), price_desc (đắt nhất trước), newest (mới nhất)',
        },
        limit: {
          type: Type.INTEGER,
          description: 'Số lượng sản phẩm tối đa trả về (mặc định 6, tối đa 10)',
        },
      },
    },
  },
  {
    name: 'get_store_policies',
    description:
      'Tra cứu chính sách chính thức của PhoneStore: bảo hành (warranty), đổi trả (return), giao hàng (shipping), thanh toán (payment), mã giảm giá (voucher), liên hệ/showroom (contact), hoặc tất cả (all).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        topic: {
          type: Type.STRING,
          description: 'Chủ đề cần tra cứu: warranty | return | shipping | payment | voucher | contact | all',
        },
      },
    },
  },
  {
    name: 'get_my_recent_orders',
    description:
      'Kiểm tra danh sách các đơn hàng gần nhất và trạng thái giao hàng của khách hàng đang đăng nhập.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: {
          type: Type.INTEGER,
          description: 'Số lượng đơn hàng gần nhất cần lấy (mặc định 5)',
        },
      },
    },
  },
];

const isGeminiConfigured = () => {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && !key.includes('your_gemini_api_key'));
};

const executeSearchProducts = async (args = {}) => {
  const filter = { isDeleted: false };

  if (isNonEmpty(args.brand)) {
    filter.brand = { $regex: escapeRegex(args.brand.trim()), $options: 'i' };
  }

  if (isNonEmpty(args.keyword)) {
    const regex = { $regex: escapeRegex(args.keyword.trim()), $options: 'i' };
    filter.$or = [{ productName: regex }, { brand: regex }, { description: regex }];
  }

  const minP = typeof args.minPrice === 'number' && Number.isFinite(args.minPrice) ? args.minPrice : null;
  const maxP = typeof args.maxPrice === 'number' && Number.isFinite(args.maxPrice) ? args.maxPrice : null;
  if (minP !== null || maxP !== null) {
    filter.price = {};
    if (minP !== null) filter.price.$gte = Math.max(0, minP);
    if (maxP !== null) filter.price.$lte = Math.max(0, maxP);
  }

  if (args.inStockOnly) {
    filter.stockQuantity = { $gt: 0 };
  }

  let sortOption = { _id: -1 };
  if (args.sort === 'price_asc') sortOption = { price: 1 };
  else if (args.sort === 'price_desc') sortOption = { price: -1 };

  const safeLimit = Math.min(Math.max(Number(args.limit) || 6, 1), 10);
  const products = await Product.find(filter).sort(sortOption).limit(safeLimit).lean();

  const allBrands = await Product.distinct('brand', { isDeleted: false });

  return {
    totalFound: products.length,
    availableBrands: allBrands.filter(Boolean),
    products: products.map((p) => ({
      _id: p._id.toString(),
      productName: p.productName,
      brand: p.brand,
      price: p.price,
      stockQuantity: p.stockQuantity,
      inStock: (p.stockQuantity || 0) > 0,
      description: p.description,
      image: p.image,
    })),
  };
};

const executeGetStorePolicies = (args = {}) => {
  const topic = typeof args.topic === 'string' ? args.topic.trim().toLowerCase() : 'all';
  if (topic !== 'all' && STORE_POLICIES[topic]) {
    return { topic, policy: STORE_POLICIES[topic] };
  }
  return { topic: 'all', policies: STORE_POLICIES };
};

const executeGetMyRecentOrders = async (args = {}, user = null) => {
  if (!user) {
    return {
      authenticated: false,
      message: 'Khách hàng chưa đăng nhập. Hãy mời khách đăng nhập để kiểm tra trạng thái đơn hàng.',
    };
  }

  const safeLimit = Math.min(Math.max(Number(args.limit) || 5, 1), 10);
  const orders = await Order.find({ user: user._id })
    .sort({ orderDate: -1 })
    .limit(safeLimit)
    .populate('items.product', 'productName')
    .lean();

  return {
    authenticated: true,
    totalFound: orders.length,
    orders: orders.map((o) => ({
      orderId: o._id.toString(),
      shortId: o._id.toString().slice(-8).toUpperCase(),
      orderDate: o.orderDate,
      status: o.orderStatus,
      statusLabel: ORDER_STATUS_VI[o.orderStatus] || o.orderStatus,
      finalTotal: o.finalTotal,
      discount: o.discount || 0,
      items: (o.items || []).map((it) => ({
        productName: it.product?.productName || 'Sản phẩm',
        quantity: it.quantity,
      })),
    })),
  };
};

const executeToolCall = async (call, user, collectedProductsMap) => {
  const { name, args } = call;

  if (name === 'search_products') {
    const result = await executeSearchProducts(args || {});
    for (const p of result.products) {
      if (!collectedProductsMap.has(p._id)) {
        collectedProductsMap.set(p._id, p);
      }
    }
    return result;
  }

  if (name === 'get_store_policies') {
    return executeGetStorePolicies(args || {});
  }

  if (name === 'get_my_recent_orders') {
    return executeGetMyRecentOrders(args || {}, user);
  }

  return { error: `Không tìm thấy công cụ: ${name}` };
};

const sanitizeHistory = (history) => {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (item) =>
        item &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .slice(-10)
    .map((item) => ({
      role: item.role,
      parts: [{ text: item.text.trim().slice(0, 1000) }],
    }));
};

const chatWithAssistant = async ({ message, history = [], user = null }) => {
  if (!isNonEmpty(message)) {
    throw new AppError('Vui lòng nhập câu hỏi của bạn!', 400);
  }

  if (!isGeminiConfigured()) {
    throw new AppError(
      'Chatbot AI chưa được cấu hình GEMINI_API_KEY. Vui lòng thêm GEMINI_API_KEY vào file backend/.env (hoặc biến môi trường trên server deploy).',
      503
    );
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

  const contents = [
    ...sanitizeHistory(history),
    {
      role: 'user',
      parts: [{ text: message.trim().slice(0, 1000) }],
    },
  ];

  const collectedProductsMap = new Map();
  const toolsUsed = [];

  try {
    let response = null;

    for (let round = 0; round < 4; round += 1) {
      response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          tools: [{ functionDeclarations: FUNCTION_DECLARATIONS }],
          temperature: 0.4,
        },
      });

      const functionCalls = response.functionCalls;
      if (!functionCalls || functionCalls.length === 0) {
        break;
      }

      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent);
      }

      const functionResponseParts = await Promise.all(
        functionCalls.map(async (call) => {
          toolsUsed.push(call.name);
          const toolResult = await executeToolCall(call, user, collectedProductsMap);
          return {
            functionResponse: {
              name: call.name,
              response: toolResult,
            },
          };
        })
      );

      contents.push({
        role: 'user',
        parts: functionResponseParts,
      });
    }

    const replyText =
      (response?.text || '').trim() ||
      'Xin lỗi, mình chưa thể tạo phản hồi lúc này. Bạn thử diễn đạt lại câu hỏi giúp mình nhé!';

    return {
      reply: replyText,
      products: Array.from(collectedProductsMap.values()).slice(0, 4),
      toolsUsed: Array.from(new Set(toolsUsed)),
    };
  } catch (err) {
    console.error('[GEMINI AI ERROR]', err?.message || err);
    const status = err?.status || err?.code;
    if (status === 429) {
      throw new AppError(
        'Trợ lý AI đang nhận quá nhiều yêu cầu, bạn vui lòng thử lại sau vài giây nhé!',
        429
      );
    }
    if (status === 401 || status === 403 || String(err?.message || '').includes('API_KEY')) {
      throw new AppError(
        'GEMINI_API_KEY không hợp lệ hoặc chưa được cấp quyền. Vui lòng kiểm tra lại cấu hình.',
        503
      );
    }
    throw new AppError('Trợ lý AI đang tạm bận, vui lòng thử lại sau ít phút!', 502);
  }
};

module.exports = {
  chatWithAssistant,
  isGeminiConfigured,
  executeSearchProducts,
  executeGetStorePolicies,
};
