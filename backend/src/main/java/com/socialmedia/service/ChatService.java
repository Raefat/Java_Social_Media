package com.socialmedia.service;

import com.socialmedia.dto.Dtos;
import com.socialmedia.entity.Message;
import com.socialmedia.entity.User;
import com.socialmedia.repository.MessageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ChatService {

    private final MessageRepository messageRepository;
    private final UserService userService;

    public ChatService(MessageRepository messageRepository, UserService userService) {
        this.messageRepository = messageRepository;
        this.userService = userService;
    }

    @Transactional
    public Dtos.MessageDto send(String senderUsername, Dtos.SendMessageRequest req) {
        User sender = userService.getByUsername(senderUsername);
        User recipient = userService.getById(req.recipientId());
        Message m = new Message();
        m.setSender(sender);
        m.setRecipient(recipient);
        m.setContent(req.content().trim());
        messageRepository.save(m);
        return toDto(m);
    }

    /** Conversation history with the given user; marks their messages to me as read. */
    @Transactional
    public List<Dtos.MessageDto> conversation(String username, Long otherUserId) {
        User me = userService.getByUsername(username);
        messageRepository.markConversationRead(me.getId(), otherUserId);
        return messageRepository.findConversation(me.getId(), otherUserId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Dtos.ConversationDto> conversations(String username) {
        User me = userService.getByUsername(username);
        return messageRepository.findPartnerIds(me.getId()).stream()
                .map(partnerId -> {
                    User partner = userService.getById(partnerId);
                    Message last = messageRepository.findLastBetween(me.getId(), partnerId);
                    long unread = messageRepository.countByRecipientIdAndSenderIdAndIsReadFalse(me.getId(), partnerId);
                    return new Dtos.ConversationDto(UserService.toDto(partner),
                            last != null ? last.getContent() : "",
                            last != null ? last.getCreatedAt() : null,
                            unread);
                })
                .sorted((a, b) -> {
                    if (a.lastAt() == null) return 1;
                    if (b.lastAt() == null) return -1;
                    return b.lastAt().compareTo(a.lastAt());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadTotal(String username) {
        User me = userService.getByUsername(username);
        return messageRepository.countByRecipientIdAndIsReadFalse(me.getId());
    }

    private Dtos.MessageDto toDto(Message m) {
        return new Dtos.MessageDto(m.getId(), m.getSender().getId(), m.getRecipient().getId(),
                m.getContent(), m.getCreatedAt(), m.isRead());
    }
}
