"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteConversation = exports.updateConversation = exports.getConversation = exports.createConversation = exports.listConversations = void 0;
const prisma_1 = require("../../config/prisma");
const errors_1 = require("../../common/errors");
const listConversations = async (userId, query = {}) => {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(50, Math.max(1, query.limit ?? 20));
    const where = {
        userId,
        deletedAt: null
    };
    if (query.search) {
        where.title = { contains: query.search };
    }
    const sortField = ['createdAt', 'updatedAt', 'title'].includes(query.sort ?? '') ? query.sort : 'updatedAt';
    const orderBy = { [sortField]: 'desc' };
    const [items, total] = await Promise.all([
        prisma_1.prisma.aIConversation.findMany({
            where,
            orderBy,
            skip: (page - 1) * limit,
            take: limit,
            include: { _count: { select: { messages: true } } }
        }),
        prisma_1.prisma.aIConversation.count({ where })
    ]);
    return { items, total, page, limit };
};
exports.listConversations = listConversations;
const createConversation = async (userId, title) => {
    const conversation = await prisma_1.prisma.aIConversation.create({
        data: { userId, title: title ?? 'New conversation' },
        include: { _count: { select: { messages: true } } }
    });
    return conversation;
};
exports.createConversation = createConversation;
const getConversation = async (userId, id) => {
    const conversation = await prisma_1.prisma.aIConversation.findFirst({
        where: { id, userId, deletedAt: null },
        include: { _count: { select: { messages: true } } }
    });
    if (!conversation) {
        throw errors_1.errors.notFound('Conversation not found');
    }
    return conversation;
};
exports.getConversation = getConversation;
const updateConversation = async (userId, id, title) => {
    const conversation = await prisma_1.prisma.aIConversation.findFirst({
        where: { id, userId, deletedAt: null }
    });
    if (!conversation) {
        throw errors_1.errors.notFound('Conversation not found');
    }
    const updated = await prisma_1.prisma.aIConversation.update({
        where: { id: conversation.id },
        data: { title, updatedAt: new Date() }
    });
    return updated;
};
exports.updateConversation = updateConversation;
const deleteConversation = async (userId, id) => {
    const conversation = await prisma_1.prisma.aIConversation.findFirst({
        where: { id, userId, deletedAt: null }
    });
    if (!conversation) {
        throw errors_1.errors.notFound('Conversation not found');
    }
    const updated = await prisma_1.prisma.aIConversation.update({
        where: { id: conversation.id },
        data: { deletedAt: new Date() }
    });
    return updated;
};
exports.deleteConversation = deleteConversation;
//# sourceMappingURL=conversations.service.js.map