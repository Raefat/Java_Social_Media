package com.socialmedia.repository;

import com.socialmedia.entity.Friendship;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FriendshipRepository extends JpaRepository<Friendship, Long> {

    @Query("select f from Friendship f where (f.requester.id = :a and f.addressee.id = :b) or (f.requester.id = :b and f.addressee.id = :a)")
    Optional<Friendship> findBetween(@Param("a") Long a, @Param("b") Long b);

    @Query("select f from Friendship f join fetch f.requester where f.addressee.id = :userId and f.status = 'PENDING' order by f.createdAt desc")
    List<Friendship> findPendingIncoming(@Param("userId") Long userId);

    @Query("select f from Friendship f where (f.requester.id = :userId or f.addressee.id = :userId) and f.status = 'ACCEPTED'")
    List<Friendship> findAccepted(@Param("userId") Long userId);

    @Query("select case when f.requester.id = :userId then f.addressee.id else f.requester.id end " +
           "from Friendship f where (f.requester.id = :userId or f.addressee.id = :userId) and f.status = 'ACCEPTED'")
    List<Long> findFriendIds(@Param("userId") Long userId);

    long countByAddresseeIdAndStatus(Long addresseeId, Friendship.Status status);
}
