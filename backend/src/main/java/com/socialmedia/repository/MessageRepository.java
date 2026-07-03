package com.socialmedia.repository;

import com.socialmedia.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("select m from Message m where (m.sender.id = :a and m.recipient.id = :b) or (m.sender.id = :b and m.recipient.id = :a) order by m.createdAt asc")
    List<Message> findConversation(@Param("a") Long a, @Param("b") Long b);

    @Query("select distinct case when m.sender.id = :userId then m.recipient.id else m.sender.id end " +
           "from Message m where m.sender.id = :userId or m.recipient.id = :userId")
    List<Long> findPartnerIds(@Param("userId") Long userId);

    @Query("select m from Message m where (m.sender.id = :a and m.recipient.id = :b) or (m.sender.id = :b and m.recipient.id = :a) order by m.createdAt desc limit 1")
    Message findLastBetween(@Param("a") Long a, @Param("b") Long b);

    long countByRecipientIdAndSenderIdAndIsReadFalse(Long recipientId, Long senderId);

    long countByRecipientIdAndIsReadFalse(Long recipientId);

    @Modifying
    @Query("update Message m set m.isRead = true where m.recipient.id = :recipientId and m.sender.id = :senderId and m.isRead = false")
    void markConversationRead(@Param("recipientId") Long recipientId, @Param("senderId") Long senderId);
}
