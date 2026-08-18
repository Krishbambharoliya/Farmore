import Chat from '../models/Chat.jsx';
import Order from '../models/Order.jsx';

// @desc    Send message inside approved order channel
// @route   POST /api/chats
// @access  Private (Buyer/Farmer)
export const sendMessage = async (req, res) => {
  try {
    const { orderId, message } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order reference not found' });
    }

    // Security check: Only allow chat if order is approved, paid, in transit, delivered or completed
    // It is blocked for 'pending' or 'cancelled' orders
    const allowedStatuses = ['approved', 'paid', 'in_transit', 'delivered', 'completed'];
    if (!allowedStatuses.includes(order.orderStatus)) {
      return res.status(403).json({
        success: false,
        message: 'Chat channel is locked. You can only communicate once the order is approved by the seller.',
      });
    }

    // Determine receiver
    const senderId = req.user._id.toString();
    let receiverId;

    if (senderId === order.buyer.toString()) {
      receiverId = order.farmer;
    } else if (senderId === order.farmer.toString()) {
      receiverId = order.buyer;
    } else {
      return res.status(403).json({ success: false, message: 'You are not part of this order transaction' });
    }

    // File attachments handler (Multer upload)
    let attachmentPath = '';
    if (req.file) {
      attachmentPath = `/uploads/${req.file.filename}`;
    }

    const chat = await Chat.create({
      order: orderId,
      sender: senderId,
      receiver: receiverId,
      message: message || '',
      attachment: attachmentPath,
      isRead: false,
    });

    res.status(201).json({ success: true, chat });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get message logs for an order
// @route   GET /api/chats/:orderId
// @access  Private (Buyer/Farmer)
export const getChatLogs = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order reference not found' });
    }

    // Verify participant
    if (
      order.buyer.toString() !== req.user._id.toString() &&
      order.farmer.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Access denied to this chat logs' });
    }

    const chats = await Chat.find({ order: req.params.orderId }).sort({ createdAt: 1 });

    // Mark messages sent by the other user as read
    await Chat.updateMany(
      { order: req.params.orderId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );

    res.status(200).json({ success: true, count: chats.length, chats });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
