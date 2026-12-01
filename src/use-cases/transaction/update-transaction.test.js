import { faker } from '@faker-js/faker';
import { UpdateTransactionUseCase } from './update-transaction.js';
import { transaction } from '../../tests/index.js';
import {
    ForbiddenError,
    TransactionNotFoundError,
} from '../../errors/index.js';

describe('UpdateTransactionUseCase', () => {
    class UpdateTransactionRepositoryStub {
        async execute() {
            return transaction;
        }
    }

    class GetTransactionByIdStub {
        async execute() {
            return transaction;
        }
    }

    const makeSut = () => {
        const updateTransactionRepository =
            new UpdateTransactionRepositoryStub();
        const getTransactionById = new GetTransactionByIdStub();
        const sut = new UpdateTransactionUseCase(
            updateTransactionRepository,
            getTransactionById,
        );

        return {
            sut,
            updateTransactionRepository,
            getTransactionById,
        };
    };

    it('should create a transaction successfully', async () => {
        // arrange
        const { sut } = makeSut();

        // act
        const result = await sut.execute(transaction.id, {
            amount: Number(faker.finance.amount()),
            user_id: transaction.user_id,
        });

        // assert
        expect(result).toEqual(transaction);
    });

    it('should call UpdateTransactionRepository with correct params', async () => {
        // arrange
        const { sut, updateTransactionRepository } = makeSut();
        const updateTransactionRepositorySpy = import.meta.jest.spyOn(
            updateTransactionRepository,
            'execute',
        );

        // act
        await sut.execute(transaction.id, {
            amount: transaction.amount,
            user_id: transaction.user_id,
        });

        // assert
        expect(updateTransactionRepositorySpy).toHaveBeenCalledWith(
            transaction.id,
            {
                amount: transaction.amount,
                user_id: transaction.user_id,
            },
        );
    });

    it('should throw ForbiddenError if transaction belongs to another user', async () => {
        // arrange
        const { sut, updateTransactionRepository } = makeSut();
        const updateTransactionRepositorySpy = import.meta.jest.spyOn(
            updateTransactionRepository,
            'execute',
        );

        // act
        const promise = sut.execute(transaction.id, {
            amount: transaction.amount,
            user_id: faker.string.uuid(),
        });

        // assert
        await expect(promise).rejects.toThrow(new ForbiddenError());
        expect(updateTransactionRepositorySpy).not.toHaveBeenCalled();
    });

    it('should throw TransactionNotFoundError if transaction is not found', async () => {
        // arrange
        const { sut, getTransactionById } = makeSut();
        import.meta.jest
            .spyOn(getTransactionById, 'execute')
            .mockResolvedValueOnce(null);

        // act
        const promise = sut.execute(transaction.id, {
            amount: transaction.amount,
            user_id: transaction.user_id,
        });

        // assert
        await expect(promise).rejects.toThrow(
            new TransactionNotFoundError(transaction.id),
        );
    });

    it('should throw if UpdateTransactionRepository throws', async () => {
        // arrange
        const { sut, updateTransactionRepository } = makeSut();
        import.meta.jest
            .spyOn(updateTransactionRepository, 'execute')
            .mockRejectedValueOnce(new Error());

        // act
        const promise = sut.execute(transaction.id, {
            amount: transaction.amount,
            user_id: transaction.user_id,
        });

        // assert
        await expect(promise).rejects.toThrow();
    });
});
